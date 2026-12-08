import {categories,places,people,status,user,cat,read,change,renew,stats,level,publish,act,KEY,certify,FREE_POINTS} from './model.js';
import {icon,avatar,logo} from './art.js';
import {recommend,diagram,mapCaption,formatDistance} from './campus.js';
import {parseRequest} from './assistant.js';
import {routeResults,plannerBadge,privacyPanel,actionForm} from './features.js';
import {welcomeStrip,guideContent,flowView,creditView,quickForm} from './experience.js';
let showWelcome=false,firstPage='';
let selectedRouteTask='';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>(n/100).toFixed(2).replace(/\.?0+$/,'')||'0';
const time=n=>new Intl.DateTimeFormat('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false}).format(n);
const date=n=>new Intl.DateTimeFormat('zh-CN',{month:'numeric',day:'numeric'}).format(n);
function when(n){const today=new Date(),tomorrow=new Date();tomorrow.setDate(today.getDate()+1);return (new Date(n).toDateString()===today.toDateString()?'今天':new Date(n).toDateString()===tomorrow.toDateString()?'明天':date(n))+' '+time(n);}
const formTime=n=>new Date(n-new Date(n).getTimezoneOffset()*60000).toISOString().slice(0,16);
const params=()=>new URLSearchParams(location.hash.split('?')[1]||'');
const page=()=>location.hash.slice(1).split('?')[0]||'home';
const names={home:'首页',market:'任务广场',publish:'发布任务',orders:'我的订单',profile:'个人中心'};
const navIcons={home:'home',market:'grid',publish:'plus',orders:'list',profile:'person'};
let d,homeTab='hot',orderTab='owner',orderStatus='all',modal='',taskId='',actionMode='',pCat='parcel',free=false;
let market={category:'all',q:'',sort:'new',from:'',to:''},toastTimer;
const me=()=>user(d.role);
function toast(msg,error=false){
 const box=$('#dialog').open?$('#dialogNotice'):$('#toast');
 if(!box)return;
 for(const prior of document.querySelectorAll('#toast.on,#dialogNotice.on'))prior.classList.remove('on');
 box.innerHTML=icon(error?'info':'check',17)+'<span>'+esc(msg)+'</span>';box.classList.toggle('error',error);box.classList.add('on');
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.classList.remove('on'),3400);
}
function go(url){close();if(location.hash==='#'+url){onRoute();}else location.hash=url;}
function close(){if($('#dialog').open)$('#dialog').close();modal='';actionMode='';}
function options(list,val,placeholder=''){return (placeholder?'<option value="">'+placeholder+'</option>':'')+list.map(p=>`<option ${val===p?'selected':''}>${esc(p)}</option>`).join('');}
const btn=(action,label,cl='secondary',extra='')=>`<button type="button" class="${cl}" data-a="${action}" ${cl.split(' ').includes('tab')&&!extra.includes('aria-pressed')?'aria-pressed="'+cl.split(' ').includes('on')+'"':''} ${extra}>${label}</button>`;
const pill=(text,cl='')=>`<span class="pill ${cl}">${text}</span>`;
const empty=(msg,action='')=>`<div class="empty">${icon('compass',30)}<p>${msg}</p>${action}</div>`;
const tagline=(ic,title)=>`<h2 class="sectitle">${icon(ic,21)}${title}</h2>`;
function messages(){return d.tasks.filter(t=>t.owner===d.role||t.runner===d.role).flatMap(t=>t.events.filter(e=>e.by!==d.role).map(e=>({...e,id:t.id,title:t.title}))).sort((a,b)=>b.at-a.at);}
function nav(mobile){return Object.entries(names).filter(([k])=>mobile||k!=='publish').map(([k,v])=>`<a href="#${k}" class="${page()===k?'sel ':''}${k==='publish'?'navpub':''}" ${page()===k?'aria-current="page"':''}>${mobile?icon(navIcons[k],21):''}<span>${v}</span></a>`).join('');}
function shell(){
 const u=me(),hasNew=messages().some(e=>e.at>(d.seen[d.role]||0));
 $('#header').innerHTML=`<div class="headin"><a class="brand" href="#home" aria-label="校搭首页">${logo}<b>校搭</b><strong>CampusLink</strong></a><nav class="desktopnav" aria-label="主导航">${nav(false)}</nav><div class="headtools">${btn('campus',icon('pin',16)+'<span><span class="campus-university">山东大学 · </span>中心校区</span>'+icon('down',13),'campuspick')}${btn('messages',icon('bell',21)+(hasNew?'<i></i>':''),'bell','aria-label="消息中心"')}<span class="divider"></span>${btn('roles',avatar(u,34)+icon('down',13),'rolepick','aria-label="切换演示角色"')}</div></div>`;
 $('#mobile').innerHTML=nav(true);
 $('#footer').innerHTML=`<span>${icon('info',15)} 单设备演示 · 数据保存在当前浏览器</span><span>虚构任务与用户 · 模拟认证与支付 · 无校方授权</span>${btn('guide','演示指南','textbtn')}`;
 document.title=(names[page()]||'首页')+' · 校搭 CampusLink';
}
function taskCard(t,match=null){
 const [category,label,ic]=cat(t.category),owner=user(t.owner),credit=stats(d,t.owner).credit,remaining=t.deadline-Date.now();
 const open=t.state==='open',expired=open&&remaining<=0,urgent=open&&remaining>0&&remaining<=7200000;
 const timing=t.state==='done'?'完成于 '+when(t.finished):t.state==='cancel'?'取消于 '+when(t.events.find(e=>e.text.includes('取消'))?.at||t.created):when(t.deadline)+' 截止';
 const amount=t.fee?'<small>¥</small>'+money(t.fee):'免费互助';
 return `<button class="taskcard" data-a="task" data-id="${t.id}"><span class="cardtop"><span class="chip ${category}">${icon(ic,16)}${label}</span><span class="taskstate state-${expired?'cancel':t.state}">${expired?'已截止':status[t.state]}</span></span>
 <span class="taskheading"><strong class="tasktitle">${esc(t.title)}</strong><span class="reward ${t.fee?'':'gratis'}">${amount}<small class="rewardcaption">${t.fee?'任务悬赏':'完成 +5 积分'}</small></span></span>
 ${plannerBadge(match?.task?match:null)}<span class="routepair"><span><i>取</i>${esc(t.from)}</span><span><i>送</i>${esc(t.to)}</span></span>
 <span class="dueline ${urgent?'urgent':''}">${icon('clock',15)}${timing}${urgent?'<em>剩 '+Math.ceil(remaining/60000)+' 分钟</em>':''}</span>
 <span class="cardfoot"><span class="author">${avatar(owner,26)}${owner.name}</span><span class="creditmini" title="${credit} 分">${icon('shield',14)}${level(credit)}</span></span></button>`;
}
function categoryTiles(){return `<div class="categories">${categories.map(([id,name,ic])=>`<button class="category ${id}" data-a="category" data-id="${id}"><span class="catpic">${icon(ic,32)}</span><b>${name}</b></button>`).join('')}</div>`;}
function profileMini(){
 const s=stats(d,d.role),u=me();
 return `<section class="panel personal"><div class="secthead">${tagline('person','我的互助')}${btn('roles',icon('swap',14)+'切换角色','textbtn')}</div><div class="miniident">${avatar(u,48)}<div><strong>${u.name}</strong><span class="verified">${icon('shield',13)} ${d.certified[u.id]?'校园认证 · 模拟':'尚未模拟认证'}</span></div></div><div class="ministats"><div><b>${s.helped}</b><span>帮助同学</span></div><div><b>${s.credit}</b><span>信用分</span></div><div><b><small>¥</small>${money(s.balance)}</b><span>模拟收益</span></div></div></section>`;
}
function popularity(t){
 const sampleInterest=[28,24,19,11,18,15,12,8,10,9,7,6];
 return (t.id.startsWith('sample-')?sampleInterest[Number(t.id.slice(7))]||0:0)+(t.viewers?.length||0);
}
function home(){
 const available=d.tasks.filter(t=>t.state==='open'&&t.deadline>Date.now());
 const list=homeTab==='near'?available.filter(t=>t.from===d.location):available.slice().sort((a,b)=>popularity(b)-popularity(a)||b.created-a.created);
 return `<section class="hero"><div class="herotext"><span class="herotag">${icon('pin',15)} 山东大学 · 中心校区</span><h1>顺路搭把手，<br><em>校园更自由。</em></h1><p class="herodesc">当前有 ${available.length} 个待接任务，其中 ${available.filter(t=>!t.fee).length} 个为免费互助。</p><div class="heroactions"><a href="#publish" class="primary">${icon('plus',17)} 发布任务</a><a href="#market" class="secondary">${icon('compass',17)} 去接单</a></div></div></section>${showWelcome&&firstPage==='home'?welcomeStrip():''}
 <div class="homegrid"><div class="homeleft"><section class="panel categorypanel"><div class="secthead">${tagline('grid','任务分类')}</div>${categoryTiles()}</section><section class="feed"><div class="secthead">${tagline('flame','校园任务')}<a href="#market" class="textbtn">查看全部 ${icon('chev',13)}</a></div><div class="feedfilters">${btn('hot','热门任务',homeTab==='hot'?'tab on':'tab')}${btn('near',icon('pin',14)+'附近任务',homeTab==='near'?'tab on':'tab')}${homeTab==='near'?btn('campus',esc(d.location)+icon('down',12),'textbtn'):''}</div><div class="cards">${list.slice(0,6).map(taskCard).join('')||empty('这个取件点暂时没有待接任务。',btn('campus','更换附近位置'))}</div></section></div>
 <aside>${profileMini()}<section class="routebox"><div class="home-campus-map">${diagram(recommend([],'北门','知新楼',d.role),null,true)}</div><div class="routebody"><div class="secthead">${tagline('route','顺路互助')}</div><p>看看沿途有哪些同学需要帮忙。</p>${btn('route',icon('route',16)+' 匹配我的路线','routebtn')}</div></section><div class="demonote">${icon('info',16)}<div><b>校园演示站</b><p>虚构用户与任务，支持双角色体验。</p></div></div></aside></div>`;
}
function marketList(){
 const q=market.q.trim().toLocaleLowerCase();
 const plan=recommend(d.tasks,market.from,market.to,d.role);
 const lookup=new Map(plan?.matches.map(m=>[m.task.id,m])||[]);
 const list=d.tasks.filter(t=>t.state==='open'&&t.deadline>Date.now()&&(!plan||lookup.has(t.id))&&(market.category==='all'||market.category===t.category)&&[t.title,t.description,t.from,t.to,cat(t.category)[1]].join(' ').toLocaleLowerCase().includes(q));
 list.sort((a,b)=>market.sort==='fee'?b.fee-a.fee:market.sort==='urgent'?a.deadline-b.deadline:plan&&market.sort==='fit'?lookup.get(b.id).fit-lookup.get(a.id).fit||b.fee-a.fee:b.created-a.created);
 return `${routeResults(plan,list.map(t=>lookup.get(t.id)),selectedRouteTask)}<div class="listinfo">共 ${list.length} 个${plan?'顺路':'待接'}任务</div><div class="cards marketcards">${list.map(t=>taskCard(t,lookup.get(t.id))).join('')||empty('没有找到符合条件的任务。',btn('resetFilters','清除筛选，查看全部任务'))}</div>`;
}
const title=(h,sub,action='')=>`<div class="pagetitle"><div><h1>${h}</h1><p>${sub}</p></div>${action}</div>`;
function marketPage(){return `${title('任务广场','发现校内需求，接一单顺路的互助。','<a class="primary pagepub" href="#publish">'+icon('plus',16)+' 发布任务</a>')}<section class="panel marketfilters"><div class="searchrow"><label class="search">${icon('search')}<input id="search" type="search" value="${esc(market.q)}" placeholder="搜索任务、地点或关键词" aria-label="搜索任务"></label><select id="sort" aria-label="任务排序">${[...(market.from?[['fit','顺路优先']]:[]),['new','最新发布'],['fee','报酬优先'],['urgent','即将截止']].map(([k,v])=>`<option value="${k}" ${market.sort===k?'selected':''}>${v}</option>`).join('')}</select></div><div class="filterrow">${[['all','全部分类'],...categories].map(([id,label])=>btn('filter',label,'tab '+(market.category===id?'on':''),`data-id="${id}"`)).join('')}${btn('route',icon('route',15)+' 顺路匹配','textbtn')}</div>${market.from?`<div class="routefilter">${icon('route',16)} ${esc(market.from)} 至 ${esc(market.to)} ${btn('clearroute','清除路线','textbtn')}</div>`:''}</section><section id="results">${marketList()}</section>`;}
function publishPage(){return `${title('发布任务','把需求说清楚，让顺路的同学更容易接单。')}<div class="twocol publishlayout"><div class="compose">${quickForm()}<form id="publishForm" class="panel formpanel"><p id="parseSummary" class="hint" aria-live="polite" hidden></p><div class="secthead"><h2>任务信息</h2><span id="draftStatus" class="draftstatus" role="status"></span></div><fieldset><legend>任务分类</legend><div class="filterrow">${categories.map(([id,name,ic])=>btn('pickcat',icon(ic,15)+name,'tab '+(id===pCat?'on':''),`data-id="${id}" aria-pressed="${id===pCat}"`)).join('')}</div></fieldset><label>任务标题<input name="title" required minlength="2" maxlength="50" placeholder="例如：帮取一个小件快递"></label><label>详细需求<textarea name="description" required minlength="4" maxlength="500" rows="3" placeholder="需要做什么？在哪里交接？"></textarea></label><details id="privateFields" class="privatefields"><summary>私密交接信息（选填）</summary><label>模拟取件码或交接暗号<input name="privateNote" maxlength="400" placeholder="仅填模拟取件码、交接暗号等"><small class="muted">接单后仅履约双方可见，请使用虚构信息。</small></label></details><div class="formpair"><label>取件地点<select name="from" required>${options(places,'','选择取件地点')}</select></label><label>送达地点<select name="to" required>${options(places,'','选择送达地点')}</select></label></div><div class="deadlinefield"><label>截止时间<input name="deadline" type="datetime-local" required min="${formTime(Date.now()+60000)}" value="${formTime(Date.now()+2*3600000)}"></label><div class="timepresets" aria-label="快捷截止时间">${[[30,'30 分钟内'],[60,'1 小时内'],[120,'2 小时内']].map(([m,l])=>btn('duePreset',l,'tab',`data-id="${m}"`)).join('')}</div></div><fieldset><legend>互助方式</legend><div class="filterrow">${btn('paid','有偿跑腿','tab '+(!free?'on':''))}${btn('free','免费互助','tab '+(free?'on':''))}</div></fieldset><label id="feeField" ${free?'hidden':''}>悬赏金额（元）<input name="fee" type="number" step=".01" min=".01" max="500" value="5" required ${free?'disabled':''}></label><p class="hint">${icon('info',15)} <span id="payHint">确认完成后模拟结算，无真实资金交易。</span></p><div class="formerror" role="alert"></div><button class="primary" type="submit">${icon('plus',17)} 确认发布</button></form></div><aside>${profileMini()}<section class="panel"><h2>发布后会怎样？</h2><ol class="steps"><li>任务进入广场，同学确认接单。</li><li>接单者更新进度并提交交付。</li><li>你确认完成，双方可留下评价。</li></ol></section></aside></div>`;}
function orders(){const list=d.tasks.filter(t=>t[orderTab]===d.role&&(orderStatus==='all'||t.state===orderStatus)).sort((a,b)=>b.created-a.created);return `${title('我的订单',me().name+'的校园互助记录','<a class="primary pagepub" href="#publish">'+icon('plus',16)+' 发布任务</a>')}<div class="panel"><div class="secthead"><div class="filterrow">${btn('owner','我发布的','tab '+(orderTab==='owner'?'on':''))}${btn('runner','我接取的','tab '+(orderTab==='runner'?'on':''))}</div><select id="orderStatus" aria-label="订单状态">${Object.entries({all:'全部状态',...status}).map(([k,v])=>`<option value="${k}" ${k===orderStatus?'selected':''}>${v}</option>`).join('')}</select></div></div><div class="listinfo">${list.length} 个订单</div><div class="cards marketcards">${list.map(taskCard).join('')||empty('当前身份在这个状态下还没有订单。',orderTab==='owner'?'<a href="#publish" class="primary">发布任务</a>':'<a href="#market" class="primary">去任务广场</a>')}</div>`;}
function profile(){
 const u=me(),s=stats(d,u.id),list=d.tasks.filter(t=>t.owner===u.id||t.runner===u.id).sort((a,b)=>b.created-a.created);
 return `${title('个人中心','查看你的校园身份、互助记录与信用变化。')}<section class="panel profilehead">${avatar(u,65)}<div><h2>${u.name}</h2><p>${u.college} · 山东大学中心校区</p><span class="verified">${icon('shield',14)}${d.certified[u.id]?'校园认证 · 模拟':btn('certify','完成模拟认证（+10 分）','textbtn')}</span></div>${btn('roles',icon('swap',16)+'切换演示角色','secondary')}</section>${creditView(s)}<div class="statgrid">${[['累计互助',s.count+' 次'],['准时率',s.onTime===null?'暂无':s.onTime+'%'],['好评率',s.positive===null?'暂无':s.positive+'%'],['模拟累计收益','¥ '+money(s.balance)],['互助积分',s.points+' 分']].map(([k,v])=>`<div class="panel"><span>${k}</span><b>${v}</b></div>`).join('')}</div><details class="panel pointbook"><summary>互助积分明细 · ${s.points} 分</summary><p class="muted">每完成一次免费任务，接单者获得 ${FREE_POINTS} 分。</p>${s.pointLogs.map(p=>`<div class="record"><span>${esc(p.title)} · ${date(p.at)}</span><strong>+${p.n}</strong></div>`).join('')||'<p class="muted">完成第一单免费互助后，记录会出现在这里。</p>'}</details><div class="twocol equal"><section class="panel"><h2>信用分变化记录</h2><p class="muted">初始 60 分，上限 100。模拟认证 +10，接单者按时交付 +2，收到五星 +1，经双方确认无故取消 −5。</p><div class="scrolllist">${s.logs.map(r=>`<div class="record"><div><b>${r.label}</b><p>${esc(r.title)} · ${date(r.at)}</p></div><strong>${r.n>0?'+':''}${r.n} <small>· ${r.balance} 分</small></strong></div>`).join('')||empty('暂无信用变动')}</div></section><section class="panel"><h2>个人任务历史</h2><div class="scrolllist">${list.map(t=>`<button class="record" data-a="task" data-id="${t.id}"><div><b>${esc(t.title)}</b><p>${t.owner===u.id?'我发布的':'我接取的'} · ${date(t.created)}</p></div>${pill(status[t.state])}</button>`).join('')||empty('还没有互助记录。','<a class="secondary" href="#market">发现校园任务</a>')}</div></section></div>`;
}
function render(){shell();const pages={home,market:marketPage,publish:publishPage,orders,profile};$('#main').innerHTML=(showWelcome&&firstPage===page()&&page()!=='home'?welcomeStrip():'')+(pages[page()]||home)();if(page()==='publish')restoreDraft();}
function onRoute(){if(!d)return;close();if(page()==='market'){market={category:params().get('category')||'all',q:'',sort:params().get('from')?'fit':'new',from:params().get('from')||'',to:params().get('to')||''};}if((market.from||market.to)&&(!places.includes(market.from)||!places.includes(market.to)||market.from===market.to)){market.from='';market.to='';market.sort='new';toast('旧路线已更新，请重新选择校内地点。');}if(page()==='publish'){pCat='parcel';free=false;}render();window.scrollTo(0,0);}

function dialog(kind,heading,body,wide=false){
 modal=kind;const el=$('#dialog');el.className=wide?'wide':'';el.innerHTML=`<div class="dialoghead"><h2 id="dialogtitle">${heading}</h2>${btn('close',icon('x',20),'iconbtn','aria-label="关闭"')}</div><div id="dialogNotice" role="status" aria-live="polite"></div><div class="dialogbody">${body}</div>`;
 el.setAttribute('aria-labelledby','dialogtitle');if(!el.open)el.showModal();
}
function showRoles(){
 dialog('roles','切换演示角色',`<p class="muted">选择一位虚构同学，以对方身份发布或接取任务。</p><div class="rolelist">${people.map(u=>`<button data-a="role" data-id="${u.id}" class="roleitem ${u.id===d.role?'current':''}">${avatar(u,42)}<span><b>${u.name}</b><small>${u.college}</small></span>${u.id===d.role?pill('当前角色'):''}</button>`).join('')}</div>`);
}
function showCampus(){dialog('campus','校园与附近位置',`<form id="campusForm" class="stackform"><label>演示校区<select><option>山东大学 · 中心校区</option></select></label><label>我附近的取件点<select name="location">${options(places,d.location)}</select></label><p class="muted">首页的附近任务按这个模拟位置筛选。</p><button class="primary">保存位置</button></form>`);}
function routePreview(from,to){
 const plan=recommend([],from,to,d.role);
 return diagram(plan)+'<p class="walksummary">'+(plan?'直接步行约 '+formatDistance(plan.metres)+' · '+plan.direct+' 分钟':'请选择不同的起点和终点')+'</p>';
}
function showRoute(){
 const from=places.includes(market.from)?market.from:d.location,to=places.includes(market.to)?market.to:(from==='知新楼'?'南门':'知新楼');
 dialog('route','匹配顺路任务',`<form id="routeForm" class="stackform"><div id="routePreview">${routePreview(from,to)}</div>${mapCaption()}<div class="formpair"><label>我从哪里出发<select name="from">${options(places,from)}</select></label><label>要去哪里<select name="to">${options(places,to)}</select></label></div><p class="muted">按室外步道匹配同向任务，最多绕行 8 分钟，另计 2 分钟交接。</p><div class="formerror" role="alert"></div><button class="primary">${icon('route',16)} 匹配顺路任务</button></form>`);
}
async function showMessages(){const items=messages();d=await change(x=>{x.seen[x.role]=Date.now();});shell();dialog('messages','消息中心',`<p class="muted">${me().name}收到的订单动态</p>${items.map(e=>`<button data-a="task" data-id="${e.id}" class="record"><div><b>${user(e.by).name} · ${esc(e.text)}</b><p>${esc(e.title)} · ${when(e.at)}</p></div>${icon('chev',15)}</button>`).join('')||empty('还没有新的订单动态。')}`);}
function detail(){
 const t=d.tasks.find(t=>t.id===taskId);if(!t){close();return;}
 const owner=t.owner===d.role,runner=t.runner===d.role,expired=t.deadline<=Date.now(),ops=[];
 if(t.state==='open'&&!owner&&!expired)ops.push(['accept','我要接单','primary']);
 if(t.state==='active'&&runner)ops.push(['progress','更新进度','secondary'],['submit','提交完成','primary']);
 if(t.state==='check'&&owner)ops.push(['confirm','确认完成','primary']);
 if(t.state==='open'&&owner||t.state==='active'&&(owner||runner))ops.push(['cancel','取消任务','textbtn danger']);
 if((owner||runner)&&['active','check'].includes(t.state)){if(!t.issue?.open)ops.push(['report','反馈异常','textbtn']);else if(t.issue.by!==d.role)ops.push(['resolve','处理异常','primary']);}
 if((owner||runner)&&t.cancellation?.verdict==='pending'&&t.cancellation.by!==d.role)ops.push(['penalty','核实取消原因','primary']);
 if(t.state==='done'&&(owner||runner)&&!t.reviews.some(r=>r.by===d.role))ops.push(['review','评价对方','primary']);
 let action='';
 if(actionMode){
 const info={accept:['确认接下这个任务？','请确认能在截止时间前完成。接单后可在“我接取的”中更新履约进度。'],submit:['确认已完成交付？','提交后将通知发布者核对结果。'],confirm:['确认交付并完成订单？',t.fee?'将向接单者模拟结算 ¥'+money(t.fee)+'，并按实际履约情况记入信用记录。':'这是一次免费互助，确认后接单者获得 5 互助积分，按时交付另计信用分。'],cancel:['确认取消这个任务？','取消后将结束本次订单，双方都能在历史中查看记录。']};
 if(info[actionMode])action=`<div class="confirmpane"><b>${info[actionMode][0]}</b><p>${info[actionMode][1]}</p><div class="actions">${btn('execute','确认'+({accept:'接单',submit:'提交',confirm:'完成',cancel:'取消'})[actionMode],'primary')}${btn('backtask','返回','secondary')}</div></div>`;
 if(actionMode==='progress')action=`<form id="progressForm" class="stackform confirmpane"><label>进度说明<input name="note" required maxlength="120" placeholder="例如：已取到物品，正在前往交接点"></label><div class="actions"><button class="primary">保存进度</button>${btn('backtask','返回')}</div></form>`;
 if(actionMode==='review')action=`<form id="reviewForm" class="stackform confirmpane"><label>本次互助评分<select name="stars">${[5,4,3,2,1].map(n=>`<option value="${n}">${'★'.repeat(n)} · ${n} 星</option>`).join('')}</select></label><label>评价内容（选填）<textarea name="body" maxlength="200" placeholder="分享你的交接体验"></textarea></label><div class="actions"><button class="primary">提交评价</button>${btn('backtask','返回')}</div></form>`;
  action=actionForm(actionMode,t,btn('backtask','返回'))||action;
 }else action=ops.filter(([k])=>!t.issue?.open||!['submit','confirm','cancel'].includes(k)).map(([k,l,cl])=>btn('mode',l,cl,`data-id="${k}"`)).join('');
 const [id,label,ic]=cat(t.category);
 dialog('task','任务详情',`<div class="detailtop"><span class="chip ${id}">${icon(ic,15)}${label}</span>${pill(status[t.state],'state-'+t.state)}</div><h3 class="detailtitle">${esc(t.title)}</h3><div class="detailprice">${t.fee?'模拟悬赏 <strong>¥ '+money(t.fee)+'</strong>':'免费互助 · 完成 +5 互助积分'}</div><p class="description">${esc(t.description)}</p><div class="detailroute"><p><i class="dotstart"></i>取件 <b>${esc(t.from)}</b></p><p><i class="dotend"></i>送达 <b>${esc(t.to)}</b></p></div><p class="hint">${icon('clock',15)} ${when(t.deadline)} 截止${expired&&t.state==='open'?' · 已截止':''}</p><div class="parties"><span>发布者 <b>${user(t.owner).name}</b> · ${level(stats(d,t.owner).credit)}</span>${t.runner?'<span>接单者 <b>'+user(t.runner).name+'</b></span>':''}</div>${flowView(t,d.role)}<div class="actions taskactions">${action}</div>${privacyPanel(t,d.role)}${!action&&t.state==='check'?'<p class="hint">等待发布者 '+user(t.owner).name+' 确认交付。</p>':''}<h4>履约进度</h4><ol class="timeline">${t.events.map(e=>`<li><b>${esc(e.text)}</b><small>${user(e.by).name} · ${when(e.at)}</small></li>`).join('')}</ol>${t.reviews.length?'<h4>双方评价</h4>'+t.reviews.map(r=>`<div class="review"><b>${user(r.by).name}</b> <span>${'★'.repeat(r.stars)}</span><p>${esc(r.body||'已给出评分')}</p></div>`).join(''):''}<div class="hint">${icon('info',14)} 校园模拟任务 · 单设备演示</div>`,true);
}
async function execute(kind,extra={}){
 const role=d.role,selected=taskId;d=await change(x=>{if(x.role!==role)throw Error('演示角色已切换，请重新查看。');act(x,selected,kind,extra);});
 actionMode='';if(kind==='accept')orderTab='runner';
 render();detail();toast(({accept:'接单成功',progress:'进度已保存',submit:'已提交，等待对方确认',confirm:'订单已完成，信用记录已更新',cancel:'任务已取消',review:'评价已保存',report:'异常已通知对方',resolve:'处理结果已记录',penalty:'已记录核实结果'})[kind]);
}
function draftKey(role){return 'campuslink.ui.draft.'+role;}
function saveDraft(){
 const form=$('#publishForm');if(!form)return;
 const fields=Object.fromEntries(new FormData(form));fields.fee=form.elements.fee.value;
 const draft={fields,category:pCat,free,request:$('#naturalRequest').value};
 try{sessionStorage.setItem(draftKey(d.role),JSON.stringify(draft));if($('#draftStatus').textContent!=='草稿已暂存')$('#draftStatus').textContent='草稿已暂存';}
 catch{$('#draftStatus').textContent='当前浏览器无法暂存草稿';}
}
function clearDraft(role){try{sessionStorage.removeItem(draftKey(role));}catch{}}
function restoreDraft(){
 let draft;try{draft=JSON.parse(sessionStorage.getItem(draftKey(d.role)));}catch{return;}
 if(!draft)return;
 const f=$('#publishForm');pCat=draft.category;togglePay(Boolean(draft.free));
 for(const [key,value] of Object.entries(draft.fields)){if(f.elements[key])f.elements[key].value=value;}
 document.querySelectorAll('[data-a=pickcat]').forEach(b=>{b.classList.toggle('on',b.dataset.id===pCat);b.setAttribute('aria-pressed',b.dataset.id===pCat);});
 $('#privateFields').open=Boolean(f.elements.privateNote.value);$('#naturalRequest').value=draft.request||'';$('#draftStatus').textContent='已恢复当前角色的草稿';
}
function togglePay(isFree){free=isFree;$('#payHint').textContent=free?'免费互助完成后，接单者获得 '+FREE_POINTS+' 互助积分。':'确认完成后模拟结算，无真实资金交易。';$('#feeField').hidden=free;$('#feeField input').disabled=free;for(const k of ['free','paid']){const button=document.querySelector('[data-a="'+k+'"]'),selected=k===(free?'free':'paid');button.classList.toggle('on',selected);button.setAttribute('aria-pressed',selected);}}
async function click(e){
 const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,id=b.dataset.id;
 switch(a){
 case 'certify':d=await change(certify);render();toast('模拟认证已完成，信用记录已更新');break;
 case 'dismissGuide':showWelcome=false;b.closest('.welcome')?.remove();break;
 case 'guide':dialog('guide','体验一次校园互助',guideContent());break;
 case 'guidePublish':showWelcome=false;go('publish');break;
 case 'guideRoute':showWelcome=false;document.querySelector('.welcome')?.remove();showRoute();break;
 case 'resetFilters':go('market');break;
 case 'duePreset':$('#publishForm').elements.deadline.value=formTime(Date.now()+Number(id)*60000);document.querySelectorAll('[data-a=duePreset]').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b);});saveDraft();break;
 case 'example':$('#assistantForm textarea').value='明天下午三点前，从北门帮取一个小件快递，送到知新楼，悬赏5元，取件码123456。';$('#naturalRequest').focus();saveDraft();break;
 case 'close':close();break;case 'roles':showRoles();break;case 'role':if(page()==='publish'){saveDraft();pCat='parcel';free=false;}d=await change(x=>{x.role=id;});close();orderStatus='all';orderTab='owner';render();toast('当前角色：'+me().name);break;
 case 'campus':showCampus();break;case 'route':showRoute();break;case 'messages':await showMessages();break;
 case 'category':go('market?category='+id);break;
 case 'hot':case 'near':homeTab=a;render();break;
 case 'task':taskId=id;actionMode='';if(d.tasks.some(t=>t.id===id&&t.state==='open'&&t.owner!==d.role&&!t.viewers?.includes(d.role))){d=await change(x=>{const t=x.tasks.find(t=>t.id===id);if(t&&t.owner!==x.role){t.viewers=[...new Set([...(t.viewers||[]),x.role])];}});}detail();break;
 case 'filter':market.category=id;render();break;case 'clearroute':go('market');break;
 case 'pickcat':pCat=id;document.querySelectorAll('[data-a="pickcat"]').forEach(el=>{el.classList.toggle('on',el.dataset.id===id);el.setAttribute('aria-pressed',el.dataset.id===id);});saveDraft();break;
 case 'free':case 'paid':togglePay(a==='free');saveDraft();break;
 case 'owner':case 'runner':orderTab=a;render();break;case 'mode':actionMode=id;detail();$('#dialog .confirmpane')?.scrollIntoView({block:'nearest'});break;
 case 'backtask':actionMode='';detail();break;case 'execute':await execute(actionMode);break;
 }}
async function submit(e){
 e.preventDefault();const el=e.target,values=Object.fromEntries(new FormData(el));if(el.getAttribute('aria-busy')==='true')return;const alert=el.querySelector('.formerror');if(alert)alert.textContent='';const button=e.submitter;el.setAttribute('aria-busy','true');if(button){button.disabled=true;button.classList.add('busy');}
 try{
 switch(el.id){
 case 'publishForm':{let id;const role=d.role;d=await change(x=>{if(x.role!==role)throw Error('发布角色已改变，请重新核对。');if(!free&&Number(values.fee)<=0)throw Error('有偿跑腿须设置正数金额。');id=publish(x,{category:pCat,title:values.title,description:values.description,privateNote:values.privateNote,from:values.from,to:values.to,deadline:new Date(values.deadline).getTime(),fee:free?0:Math.round(Number(values.fee)*100)}).id;});clearDraft(role);orderTab='owner';orderStatus='all';go('orders');toast('发布成功，任务已同步到广场与我的订单');break;}
 case 'campusForm':d=await change(x=>{x.location=values.location;});close();if(page()==='home')homeTab='near';render();toast('附近位置已更新');break;
 case 'routeForm':if(values.from===values.to)throw Error('出发地与目的地须不同。');go('market?'+new URLSearchParams(values));break;
 case 'assistantForm':{
  const draft=parseRequest(values.request);const f=$('#publishForm');f.querySelectorAll('[data-a=duePreset]').forEach(b=>{b.classList.remove('on');b.setAttribute('aria-pressed','false');});
  for(const key of ['title','description','from','to','privateNote'])f.elements[key].value=draft[key]||'';
  pCat=draft.category;for(const b of f.querySelectorAll('[data-a="pickcat"]')){b.classList.toggle('on',b.dataset.id===pCat);b.setAttribute('aria-pressed',b.dataset.id===pCat);}
  togglePay(draft.fee===0);f.elements.fee.value=draft.fee??'';f.elements.deadline.value=draft.deadline?formTime(draft.deadline):'';
  const labels={category:'分类',from:'取件地点',to:'送达地点',fee:'报酬',deadline:'截止时间'},missing=Object.keys(labels).filter(k=>draft[k]==null||draft[k]==='').map(k=>labels[k]);
  $('#privateFields').open=Boolean(draft.privateNote);saveDraft();const summary=$('#parseSummary');summary.hidden=false;summary.textContent=missing.length?'草稿已填入，请补充'+missing.join('、')+'后核对发布。':'草稿已填入，请核对地点、时间和报酬后发布。';f.elements.title.focus();break;
 }
 case 'handoffForm':await execute('submit',values);break;
 case 'cancelForm':await execute('cancel',values);break;
 case 'issueForm':await execute('report',values);break;
 case 'resolveForm':await execute('resolve',values);break;
 case 'penaltyForm':await execute('penalty',values);break;
 case 'progressForm':await execute('progress',values);break;
 case 'reviewForm':await execute('review',values);break;
 }}catch(err){const box=el.querySelector('.formerror');if(box){box.textContent=err.message;box.scrollIntoView({block:'nearest'});}else toast(err.message,true);}finally{el.removeAttribute('aria-busy');if(button){button.disabled=false;button.classList.remove('busy');}}
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button[data-a]'),pending=b&&['execute','role','certify'].includes(b.dataset.a);
 if(pending){if(b.disabled)return;b.disabled=true;b.classList.add('busy');}
 try{await click(e);}catch(err){toast(err.message,true);}finally{if(pending){b.disabled=false;b.classList.remove('busy');}}
});
document.addEventListener('submit',submit);
document.addEventListener('input',e=>{if(e.target.closest('.compose')){saveDraft();if(e.target.name==='deadline')document.querySelectorAll('[data-a=duePreset]').forEach(b=>{b.classList.remove('on');b.setAttribute('aria-pressed','false');});}if(e.target.id==='search'){market.q=e.target.value;$('#results').innerHTML=marketList();}});
document.addEventListener('change',e=>{if(e.target.closest('#routeForm')){const f=$('#routeForm');$('#routePreview').innerHTML=routePreview(f.elements.from.value,f.elements.to.value);}if(e.target.id==='mapTask'){selectedRouteTask=e.target.value;$('#results').innerHTML=marketList();$('#mapTask')?.focus();}if(e.target.id==='sort'){market.sort=e.target.value;$('#results').innerHTML=marketList();}if(e.target.id==='orderStatus'){orderStatus=e.target.value;render();}});
$('#dialog').addEventListener('click',e=>{if(e.target===$('#dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}});
$('#dialog').addEventListener('close',()=>{if(!$('#dialog').open){modal='';actionMode='';}});
window.addEventListener('hashchange',onRoute);
window.addEventListener('storage',e=>{if(e.key===KEY&&d){const prev=d.role;d=read();if(prev!==d.role){close();render();toast('演示角色已在另一标签页切换');}else{if(page()!=='publish')render();else shell();if(modal==='task')detail();}}});
try{d=await change(renew);firstPage=page();showWelcome=!localStorage.getItem('campuslink.ui.guideSeen');localStorage.setItem('campuslink.ui.guideSeen','1');onRoute();}catch(err){$('#main').textContent='无法读取或保存演示数据，请允许此站点使用浏览器本地存储后刷新。';}


