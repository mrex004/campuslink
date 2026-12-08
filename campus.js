import {places} from './model.js';

// Distances are illustrative walking minutes for the demo campus.
const points=[[57,140],[227,62],[347,147],[207,152],[337,56],[359,216],[124,104],[49,45],[248,222],[146,215]];
const labels=['菜鸟驿站','图书馆','18号楼','欣园餐厅','知新楼','6号楼','打印店','东门','体育馆','理综楼'];
const lanes=[[0,6,3],[0,7,4],[0,9,5],[6,1,4],[6,3,3],[7,1,7],[1,4,4],[1,3,4],[3,2,5],[3,9,3],[3,8,4],[2,4,4],[2,5,3],[8,5,4],[8,9,4]];
const N=places.length;
const dist=Array.from({length:N},(_,i)=>Array.from({length:N},(_,j)=>i===j?0:Infinity));
const next=Array.from({length:N},(_,i)=>Array.from({length:N},(_,j)=>i===j?i:-1));
for(const [a,b,m] of lanes){dist[a][b]=dist[b][a]=m;next[a][b]=b;next[b][a]=a;}
for(let k=0;k<N;k++)for(let i=0;i<N;i++)for(let j=0;j<N;j++){
 const through=dist[i][k]+dist[k][j];
 if(through<dist[i][j]){dist[i][j]=through;next[i][j]=next[i][k];}
}
function path(a,b){const out=[a];while(a!==b){a=next[a][b];out.push(a);}return out;}
export function recommend(tasks,from,to,role,now=Date.now()){
 const a=places.indexOf(from),b=places.indexOf(to);
 if(a<0||b<0||a===b)return null;
 const direct=dist[a][b],matches=[];
 for(const task of tasks){
  if(task.state!=='open'||task.owner===role)continue;
  const p=places.indexOf(task.from),q=places.indexOf(task.to);
  if(p<0||q<0||dist[a][p]>dist[a][q]||dist[p][b]<dist[q][b])continue;
  const pickupToDrop=dist[a][p]+dist[p][q]+2,total=pickupToDrop+dist[q][b];
  const detour=total-2-direct,fit=Math.round(100*direct/(direct+detour));
  if(detour>8||fit<60||task.deadline<now+pickupToDrop*60000)continue;
  matches.push({task,fit,extra:detour+2,total,via:[...path(a,p),...path(p,q).slice(1),...path(q,b).slice(1)]});
 }
 matches.sort((a,b)=>b.fit-a.fit||b.task.fee-a.task.fee||a.task.deadline-b.task.deadline);
 return {direct,base:path(a,b),matches};
}
export function diagram(plan,match){
 const line=(nodes,color,width,dash='')=>`<polyline points="${nodes.map(i=>points[i].join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${dash}"/>`;
 const base=plan?.base||[],start=base[0],end=base.at(-1);
 return `<svg viewBox="0 0 418 246" class="campusdiagram" role="img" aria-label="校园步行路网示意，绿色为原路线，金色虚线为接单路线"><rect width="418" height="246" rx="13" fill="#eff5e9"/><g fill="#dfead8"><rect x="77" y="15" width="79" height="45" rx="9"/><rect x="250" y="101" width="56" height="29" rx="7"/><rect x="36" y="193" width="55" height="34" rx="10"/><rect x="322" y="7" width="75" height="19" rx="5"/></g>${lanes.map(([i,j])=>line([i,j],'#fffdf7',10)).join('')}${base.length?line(base,'#087f70',7):''}${match?line(match.via,'#d98b18',3,'5 5'):''}${points.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i===start||i===end?7:4}" fill="${i===start?'#087f70':i===end?'#ba7824':'#7f9b85'}" stroke="white" stroke-width="2"/><text x="${x}" y="${y-11}" text-anchor="middle" fill="#304a3b" style="paint-order:stroke;stroke:#eff5e9;stroke-width:4;font:600 13px sans-serif">${i===start?'起 · ':i===end?'终 · ':''}${labels[i]}</text>`).join('')}</svg>`;
}

