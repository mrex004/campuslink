// Distances, comparison and drawing all use the same outdoor footway graph.
import {survey} from './campus-survey.js';

const WALK_METRES_PER_MINUTE = 75;
const HANDOFF_MINUTES = 2;
const byName = new Map(survey.places.map(place => [place.name, place]));
const graph = new Map(Object.keys(survey.nodes).map(id => [id, new Map()]));
for (const road of survey.roads) {
  for (let i = 1; i < road.length; i++) {
    const a = road[i - 1], b = road[i];
    const [ax, ay] = survey.nodes[a], [bx, by] = survey.nodes[b];
    const metres = Math.hypot(ax - bx, ay - by) * survey.metersPerUnit;
    graph.get(a).set(b, metres);
    graph.get(b).set(a, metres);
  }
}

function walkingTree(start) {
  const distances = new Map([[start, 0]]), previous = new Map();
  const pending = new Set(graph.keys());
  while (pending.size) {
    let closest, best = Infinity;
    for (const id of pending) {
      const distance = distances.get(id) ?? Infinity;
      if (distance < best) { closest = id; best = distance; }
    }
    if (closest === undefined) break;
    pending.delete(closest);
    for (const [next, metres] of graph.get(closest)) {
      const distance = best + metres;
      if (distance >= (distances.get(next) ?? Infinity)) continue;
      distances.set(next, distance);
      previous.set(next, closest);
    }
  }
  return {distances, previous};
}

const trees = new Map(survey.places.map(({node}) => [node, walkingTree(node)]));
function distance(a, b) { return trees.get(a).distances.get(b) ?? Infinity; }
function path(a, b) {
  const via = [b], {previous} = trees.get(a);
  while (via[0] !== a) via.unshift(previous.get(via[0]));
  return via;
}

export function recommend(tasks, from, to, role, now = Date.now()) {
  const a = byName.get(from)?.node, b = byName.get(to)?.node;
  if (!a || !b || a === b) return null;
  const metres = distance(a, b);
  if (!Number.isFinite(metres)) return null;
  const matches = [];
  for (const task of tasks) {
    if (task.state !== 'open' || task.owner === role) continue;
    const p = byName.get(task.from)?.node, q = byName.get(task.to)?.node;
    if (!p || !q || p === q) continue;
    if (distance(a, p) > distance(a, q) || distance(p, b) < distance(q, b)) continue;
    const throughDrop = distance(a, p) + distance(p, q);
    const routeMetres = throughDrop + distance(q, b);
    const additional = Math.max(0, routeMetres - metres);
    const fit = Math.round(100 * metres / routeMetres);
    if (additional > 8 * WALK_METRES_PER_MINUTE || fit < 60) continue;
    if (task.deadline < now + (throughDrop / WALK_METRES_PER_MINUTE + HANDOFF_MINUTES) * 60000) continue;
    matches.push({
      task, fit, extra: Math.ceil(additional / WALK_METRES_PER_MINUTE - 1e-8) + HANDOFF_MINUTES,
      total: Math.ceil(routeMetres / WALK_METRES_PER_MINUTE) + HANDOFF_MINUTES,
      via: [...path(a, p), ...path(p, q).slice(1), ...path(q, b).slice(1)]
    });
  }
  matches.sort((x,y) => y.fit-x.fit || y.task.fee-x.task.fee || x.task.deadline-y.task.deadline);
  return {from, to, metres, direct:Math.ceil(metres / WALK_METRES_PER_MINUTE), base:path(a,b), matches};
}

export function formatDistance(metres) {
  return metres >= 1000 ? (metres / 1000).toFixed(1) + ' 公里' : Math.max(10, Math.round(metres / 10) * 10) + ' 米';
}

const source = survey.sources[0].url;
export function mapCaption() {
  return `<p class="mapsource">山东大学中心校区 · 济南市历城区山大南路27号<br><a href="${source}" target="_blank" rel="noopener">校方平面图 ↗</a> · <a href="${survey.sources[1].url}" target="_blank" rel="noopener">2025 会场图 ↗</a><br>按室外步道估算，通行以现场为准</p>`;
}

export function diagram(plan, match, compact = false) {
  const width = 450, scale = width / survey.width, height = survey.height * scale;
  const coord = ([x,y]) => [x * scale,y * scale];
  // Frame the whole journey, including the pickup and delivery detour.
  const focus = (match ? [...plan.base,...match.via] : plan?.base || []).map(id=>coord(survey.nodes[id]));
  const xs = focus.map(p=>p[0]), ys = focus.map(p=>p[1]);
  const left = focus.length ? Math.max(0,Math.min(...xs)-90) : 0;
  const right = focus.length ? Math.min(width,Math.max(...xs)+90) : width;
  const top = focus.length ? Math.max(0,Math.min(...ys)-50) : 0;
  const bottom = focus.length ? Math.min(height,Math.max(...ys)+50) : height;
  const line = (ids, color, weight, dash = '') => `<polyline points="${ids.map(id=>coord(survey.nodes[id]).join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${dash}"/>`;
  const colors = {field:'#b9d6ac',sport:'#c2dcb6',track:'#dfc2a9',building:'#d6ddd3',water:'#b4d9da',green:'#d4e5c9',campus:'#e9efdf'};
  const areas = survey.areas.map(({kind,points})=>`<polygon points="${points.map(p=>coord(p).join(',')).join(' ')}" fill="${colors[kind] || '#d9e4d0'}"/>`).join('');
  const active = new Map();
  for (const [name, role] of [[plan?.from,'起'],[plan?.to,'终'],[match?.task.from,'取'],[match?.task.to,'送']]) {
    if (name) active.set(name, [active.get(name),role].filter(Boolean).join('/'));
  }
  const boxes = [[left,top,left+40,top+24],[left,bottom-20,left+85,bottom]], labels = [];
  const selected = [...survey.places].sort((a,b)=>Number(active.has(b.name))-Number(active.has(a.name)));
  const clamp = (v,min,max)=>Math.max(min,Math.min(max,v));
  const dots = selected.map(p=>{
    const [x,y] = coord(survey.nodes[p.node]), role = active.get(p.name);
    if(x<left+3||x>right-3||y<top+3||y>bottom-3)return '';
    const tag = role ? role+'·'+(p.label||p.name) : p.label||p.name;
    const size = role ? 14 : 12, w = tag.length*size+7;
    const preferredX = p.anchor==='start' ? w/2 : p.anchor==='end' ? -w/2 : 0;
    const placements = [[preferredX+(p.dx||0)*scale,(p.dy||-12)*scale],[0,-15],[0,22],[w/2+8,4],[-w/2-8,4],[0,-33],[0,40]];
    for (const [dx,dy] of placements) {
      const cx=clamp(x+dx,left+w/2+3,right-w/2-3), cy=clamp(y+dy,top+size+2,bottom-4);
      const box=[cx-w/2,cy-size,cx+w/2,cy+4];
      if (boxes.some(b=>box[0]<b[2]&&box[2]>b[0]&&box[1]<b[3]&&box[3]>b[1])) continue;
      boxes.push(box);
      labels.push(`<text x="${cx}" y="${cy}" text-anchor="middle" font-size="${size}" font-weight="${role?750:550}" fill="${role?'#0c5147':'#3e554a'}" stroke="#f3f7ed" stroke-width="4" paint-order="stroke">${tag}</text>`);
      break;
    }
    return `<circle cx="${x}" cy="${y}" r="${role?5.8:3}" fill="${role?'#086b5f':'#8b9e8a'}" stroke="#fff" stroke-width="1.8"><title>${p.name}</title></circle>`;
  }).join('');
  const bar=100/survey.metersPerUnit*scale;
  return `<svg class="campusdiagram${compact?' compactmap':''}" viewBox="${left} ${top} ${right-left} ${bottom-top}" role="img" aria-label="山东大学中心校区室外步行图，北向上${plan?'，'+plan.from+'至'+plan.to:''}"><rect width="${width}" height="${height}" rx="12" fill="#edf2e6"/>${areas}${survey.roads.map(r=>line(r,'#fffdf7',4.7)).join('')}${plan?line(plan.base,'#087f70',6):''}${match?line(match.via,'#ab5c0b',3,'5 4'):''}${dots}${labels.join('')}<g transform="translate(${left+12} ${top+8})" fill="#305e50"><path d="M0 14 4 0 8 14 4 11Z"/><text x="12" y="13" font-size="12">北</text></g><g transform="translate(${left+8} ${bottom-6})" fill="#375749"><path d="M0 -4v4h${bar}v-4" fill="none" stroke="currentColor" stroke-width="1.5"/><text x="${bar+4}" y="1" font-size="10">100 m</text></g></svg>`;
}
