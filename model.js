import {survey} from './campus-survey.js';
import {protectText} from './assistant.js';
export const categories = [
  ['parcel','快递代取','box'], ['meal','食堂代买','bowl'], ['delivery','物品代送','bag'],
  ['print','资料打印','printer'], ['other','其他互助','hands']
];
export const places=survey.places.map(p=>p.name);
export const people=[
  {id:'lin',name:'林小满',college:'新闻传播学院',color:'#f1d5ad',hair:0},
  {id:'chen',name:'陈一舟',college:'计算机科学与技术学院',color:'#c5dfd5',hair:1},
  {id:'xu',name:'许知夏',college:'文学院',color:'#eed7c7',hair:2},
  {id:'zhou',name:'周时安',college:'数学学院',color:'#d4dff5',hair:3},
  {id:'lu',name:'陆可',college:'物理学院',color:'#e0d9ef',hair:0},
  {id:'gu',name:'顾南',college:'经济学院',color:'#f7debb',hair:1}
];
export const status={open:'待接单',active:'进行中',check:'待确认',done:'已完成',cancel:'已取消'};
export const user=id=>people.find(x=>x.id===id);
export const cat=id=>categories.find(x=>x[0]===id);
const H=3600000, D=H*24;
const templates=[
 ['parcel','北门交接一个小件快递','北门','学生宿舍6号楼',500,'同学已将模拟包裹带到北门，取到后请送至6号宿舍楼外。'],
 ['meal','齐园餐厅顺带一份午餐','齐园餐厅','知新楼',600,'带一份番茄炒蛋套餐，少辣。到知新楼A座外碰面。'],
 ['print','帮取两份课程讲义','邵逸夫科学馆','中心校区图书馆',450,'同学在科学馆外等候，取走印好的讲义后送到图书馆。'],
 ['delivery','把遗落的水杯带到知新楼','中心校区图书馆','知新楼',300,'从图书馆门口取走蓝色保温杯，到知新楼A座外碰面。'],
 ['other','一起把活动海报带到体育场','知新楼','中心校区体育场',0,'请帮忙携带两卷海报，到田径场西南侧碰面。'],
 ['parcel','南门代取一箱教材','南门','知新楼',800,'同学在南门交接教材，送到知新楼A座外即可。'],
 ['meal','食堂带一杯热豆浆','齐园餐厅','学生宿舍6号楼',250,'在齐园餐厅取一杯无糖热豆浆，请在楼外碰面。'],
 ['delivery','帮社团送一袋羽毛球','学生宿舍6号楼','中心校区体育场',400,'球袋放在楼下，请交给田径场边的同学。'],
 ['print','帮取装订好的实验报告','中心校区图书馆','理综楼',500,'同学在图书馆门口等候，取三本实验报告送到理综楼。'],
 ['other','借一把雨伞走到西门','中心校区图书馆','西门',0,'想借一把折叠伞，走到西门交给等候的同学。'],
 ['parcel','顺路捎一下绘画材料','北门','知新楼',650,'同学在北门等候，小纸箱内有画笔和彩纸。'],
 ['meal','带两份食堂早餐','齐园餐厅','学人大厦',400,'取两份打包好的早餐，在学人大厦外碰面。']
];
function event(by,text,at){return {by,text,at};}
function seedTask(i,now){
 const [category,title,a,b,fee,description]=templates[i];
 const owner=people[[2,3,1,4,0][i%5]].id;
 const created=now-(i+1)*330000;
 return {id:'sample-'+i,category,title,from:a,to:b,fee,description,owner,runner:null,state:'open',created,deadline:now+H*[1,2,4,3,6,5,8,10,9,4,7,6][i],events:[event(owner,'发布任务',created)],reviews:[],seed:true};
}
function initial(now){
 const tasks=templates.map((_,i)=>seedTask(i,now));
 for(let i=0;i<20;i++){
  const t=seedTask(i%templates.length,now),start=now-(i+1)*D;
  const runner=i<12?'lin':people[1+i%4].id,owner=runner==='lin'?people[1+i%4].id:'lin';
  tasks.push({...t,id:'history-'+i,owner,runner,state:'done',created:start,deadline:start+H*2,submitted:start+H,finished:start+H*1.5,events:[event(owner,'发布任务',start),event(runner,'接取任务',start+H/4),event(runner,'提交完成',start+H),event(owner,'确认完成 · 模拟结算',start+1.5*H)],reviews:[{by:owner,stars:5,body:'交接很顺利，谢谢同学！',at:start+1.6*H},{by:runner,stars:5,body:'需求清楚，按时碰面。',at:start+1.7*H}]});
 }
 return {version:1,role:'lin',location:places[0],seen:{},tasks};
}
export const KEY='campuslink.demo.v1';
export function read(){
 const raw=localStorage.getItem(KEY);
 if(raw){const d=JSON.parse(raw);if(d.version!==1||!Array.isArray(d.tasks)||!user(d.role))throw Error('此浏览器的演示数据格式无法读取。');return d;}
 const d=initial(Date.now());localStorage.setItem(KEY,JSON.stringify(d));return d;
}
export async function change(fn){
 const run=()=>{const d=read();fn(d);localStorage.setItem(KEY,JSON.stringify(d));return d;};
 return navigator.locks? navigator.locks.request(KEY,run):run();
}
export function renew(d){
 const now=Date.now();
 if(!places.includes(d.location))d.location='北门';
 if(!d.campusMapVersion){
  // Refresh only untouched sample listings. Keep real demo orders and their original addresses.
  for(const t of d.tasks){
   if(!t.seed||t.state!=='open'||!/^sample-\d+$/.test(t.id))continue;
   const template=templates[Number(t.id.slice(7))];
   if(template){const [,title,from,to,,description]=template;Object.assign(t,{title,from,to,description});}
  }
  d.campusMapVersion=1;
 }
 if(!d.certified){const joined=Math.min(now,...d.tasks.map(t=>t.created))-1;d.certified=Object.fromEntries(people.filter(u=>u.id!=='gu').map(u=>[u.id,joined]));}
 for(const t of d.tasks){if(t.seed&&t.state==='open'&&t.deadline<=now){
 const fresh=seedTask(Number(t.id.split('-')[1]),now);Object.assign(t,fresh);
 }
 if(t.privateNote===undefined){
  const title=protectText(t.title),description=protectText(t.description);
  t.title=title.clean;t.description=description.clean;
  t.privateNote=[...new Set([...title.notes,...description.notes])].join('；');
  if(!t.privateNote&&t.seed&&t.category==='parcel')t.privateNote='模拟取件码 '+String(354200+Number(t.id.split('-')[1]));
 }
 if(t.state==='active'&&!t.handoffCode)t.handoffCode=newCode();
 for(const e of t.events)e.text=protectText(e.text).clean;
 for(const r of t.reviews)r.body=protectText(r.body).clean;
 }
}
function newCode(){return String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);}
export const FREE_POINTS=5;
export function certify(d){if(d.certified[d.role])throw Error('本角色已完成模拟认证。');d.certified[d.role]=Date.now();}
export function stats(d,id){
 const done=d.tasks.filter(t=>t.state==='done'&&(t.runner===id||t.owner===id));
 const helped=done.filter(t=>t.runner===id);
 const received=done.flatMap(t=>t.reviews.filter(r=>r.by!==id));
 const ledger=[];
 if(d.certified?.[id])ledger.push({at:d.certified[id],n:10,label:'模拟校园认证',title:'首次完成模拟认证'});
 for(const t of done){
  if(t.runner===id&&t.submitted<=t.deadline)ledger.push({at:t.finished,n:2,label:'按时交付',title:t.title});
  for(const r of t.reviews)if(r.by!==id&&r.stars===5)ledger.push({at:r.at,n:1,label:'收到五星评价',title:t.title});
 }
 for(const t of d.tasks)if(t.cancellation?.by===id&&t.cancellation.verdict==='confirmed')ledger.push({at:t.cancellation.reviewedAt,n:-5,label:'已核实无故取消',title:t.title});
 let credit=60;
 const logs=ledger.sort((a,b)=>a.at-b.at).map(entry=>{
  const next=Math.max(0,Math.min(100,credit+entry.n)),delta=next-credit;
  credit=next;return {...entry,n:delta,balance:credit};
 }).reverse();
 const pointLogs=helped.filter(t=>t.fee===0).sort((a,b)=>b.finished-a.finished).map(t=>({title:t.title,at:t.finished,n:FREE_POINTS}));
 return {helped:helped.length,count:done.length,balance:helped.reduce((s,t)=>s+t.fee,0),onTime:helped.length?Math.round(helped.filter(t=>t.submitted<=t.deadline).length*100/helped.length):null,
 positive:received.length?Math.round(100*received.filter(r=>r.stars>=4).length/received.length):null,credit,logs,points:pointLogs.length*FREE_POINTS,pointLogs};
}
export const level=n=>n>=90?'信用优秀':n>=75?'信用良好':n>=60?'信用新星':'信用待提升';
export function publish(d,form){
 const now=Date.now(), title=form.title.trim(),description=form.description.trim();
 if(!cat(form.category))throw Error('请选择任务分类。');
 if(title.length<2||title.length>50||description.length<4||description.length>500)throw Error('标题须为 2–50 字，详细需求须为 4–500 字。');
 if(!places.includes(form.from)||!places.includes(form.to)||form.from===form.to)throw Error('请选择两个不同的校内地点。');
 if(!Number.isFinite(form.deadline)||form.deadline<=now)throw Error('截止时间须晚于当前时间。');
 if(!Number.isInteger(form.fee)||form.fee<0||form.fee>50000)throw Error('模拟悬赏金额须在 0–500 元之间。');
 const safeTitle=protectText(title),safeDescription=protectText(description);
 const privateNote=[...new Set([form.privateNote?.trim(),...safeTitle.notes,...safeDescription.notes].filter(Boolean))].join('；');
 if(privateNote.length>600)throw Error('私密交接信息请控制在 600 字以内。');
 const t={...form,title:safeTitle.clean,description:safeDescription.clean,privateNote,id:crypto.randomUUID(),owner:d.role,runner:null,state:'open',created:now,events:[event(d.role,'发布任务',now)],reviews:[]};
 d.tasks.unshift(t);return t;
}
export function act(d,id,action,extra={}){
 const t=d.tasks.find(x=>x.id===id),me=d.role,now=Date.now();
 if(!t)throw Error('未找到该任务。');
 const owner=t.owner===me,runner=t.runner===me;
 const allow={accept:t.state==='open'&&!owner&&t.deadline>now,progress:t.state==='active'&&runner,submit:t.state==='active'&&runner,confirm:t.state==='check'&&owner,cancel:t.state==='open'&&owner||t.state==='active'&&(owner||runner),review:t.state==='done'&&(owner||runner)&&!t.reviews.some(r=>r.by===me)};
 const participating=owner||runner,live=t.state==='active'||t.state==='check';
 allow.report=live&&participating&&!t.issue?.open;
 allow.resolve=live&&participating&&t.issue?.open&&t.issue.by!==me;
 allow.penalty=t.state==='cancel'&&participating&&t.cancellation?.verdict==='pending'&&t.cancellation.by!==me;
 if(!allow[action])throw Error('当前状态或身份无法执行此操作，请重新查看任务。');
 if(t.issue?.open&&['submit','confirm','cancel'].includes(action))throw Error('请先由另一方处理订单异常。');
 let note;
 switch(action){
 case 'accept':t.runner=me;t.state='active';t.handoffCode=newCode();note='确认接单';break;
 case 'progress':note=String(extra.note||'').trim();if(!note||note.length>120)throw Error('请填写 1–120 字进度说明。');break;
 case 'submit':
  if(!t.handoffCode||String(extra.code||'').trim()!==t.handoffCode)throw Error('交付确认码不匹配，请向发布者核对。');
  t.state='check';t.submitted=now;t.codeVerified=true;delete t.handoffCode;note='交付码核验成功，等待发布者确认';break;
 case 'confirm':t.state='done';t.finished=now;note=t.fee?'确认完成 · 已模拟结算':'确认完成 · 免费互助';break;
 case 'cancel':{
  const unjustified=t.state==='active'&&extra.reason==='unjustified';
  t.cancellation={by:me,verdict:unjustified?'pending':'none'};
  t.state='cancel';delete t.handoffCode;note=unjustified?'取消任务 · 无故取消待对方核实':'取消任务 · 不扣信用分';break;
 }
 case 'penalty':
  if(!['confirmed','waived'].includes(extra.verdict))throw Error('请选择核实结果。');
  Object.assign(t.cancellation,{verdict:extra.verdict,reviewedAt:now,reviewedBy:me});
  note=extra.verdict==='confirmed'?'双方已确认无故取消 · 取消方信用扣 5 分':'已核实为合理取消 · 不扣分';break;
 case 'report':{
  const body=String(extra.body||'').trim();if(body.length<2||body.length>180)throw Error('请填写 2–180 字的异常情况。');
  t.issue={open:true,by:me,at:now,body:protectText(body).clean};
  note='反馈异常 · '+t.issue.body;break;
 }
 case 'resolve':{
  const result=String(extra.result||'').trim();if(result.length<2||result.length>180)throw Error('请填写 2–180 字的处理结果。');
  Object.assign(t.issue,{open:false,resolvedAt:now,result:protectText(result).clean});
  note='异常已处理 · '+t.issue.result;break;
 }
 case 'review':{const stars=Number(extra.stars),body=String(extra.body||'').trim();if(!Number.isInteger(stars)||stars<1||stars>5||body.length>200)throw Error('请检查评分和评价内容。');t.reviews.push({by:me,stars,body:protectText(body).clean,at:now});note='评价了本次互助';break;}
 }
 t.events.push(event(me,protectText(note).clean,now));
}

