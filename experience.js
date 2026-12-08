import {icon} from './art.js';
import {level,status} from './model.js';

export function welcomeStrip(){
 return `<aside class="welcome" aria-label="首次体验指南"><span class="welcome-mark">${icon('compass',22)}</span><div><strong>第一次来校搭？</strong><p>切换角色，体验发单、接单与交付。</p></div><button type="button" class="textbtn" data-a="guide">体验指南</button><button type="button" class="iconbtn" data-a="dismissGuide" aria-label="收起首次体验提示">${icon('x',16)}</button></aside>`;
}
export function guideContent(){
 return `<div class="guideintro">${icon('route',25)}<p>你可以在同一浏览器里扮演求助者和接单者。所有订单、认证与支付均为模拟。</p></div><ol class="guideflow"><li><b>发布一个需求</b><p>用一句话生成任务草稿，核对取送地点、截止时间和报酬。</p></li><li><b>切换角色，顺路接单</b><p>点右上角头像切换同学，按自己的路线挑选任务。</p></li><li><b>交付、确认、积累信用</b><p>发布者提供交付码，接单者核验。确认完成后可互评，免费任务可赚互助积分。</p></li></ol><div class="actions"><button class="primary" data-a="guidePublish">${icon('plus',16)} 从发单开始</button><button class="secondary" data-a="guideRoute">${icon('route',16)} 试试顺路匹配</button></div>`;
}
export function flowView(t,role){
 const stopped=t.state==='cancel';
 const nodes=stopped?(t.runner?['open','active','cancel']:['open','cancel']):['open','active','check','done'];
 const current=nodes.indexOf(t.state);
 const instruction=t.issue?.open?'异常待处理，双方可以在下方查看反馈和处理结果。':
  ({open:t.deadline<=Date.now()?'本单已截止，无法继续接单。':role===t.owner?'等待校内同学接单。':'确认时间和路线后即可接单。',active:role===t.owner?'收到物品或服务后，将交付码告诉接单者。':'交接后输入发布者提供的确认码。',check:role===t.owner?'请核对交付结果并确认完成。':'已提交交付，等待发布者确认。',done:t.fee?'已完成模拟结算，可查看双方评价。':'免费互助已完成，积分已记入接单者账户。',cancel:t.cancellation?.verdict==='pending'?'取消原因待另一方核实。':'本次订单已结束。'})[t.state];
 return `<section class="flowview" aria-label="订单履约状态"><ol class="flowtrack" style="--steps:${nodes.length}">${nodes.map((key,i)=>`<li class="${i<current?'passed':i===current?'current':''} ${key==='cancel'?'cancelled':''}" ${i===current?'aria-current="step"':''}><span>${i<current||key==='done'&&i===current?icon('check',12):key==='cancel'?icon('x',12):'<i></i>'}</span><b>${status[key]}</b></li>`).join('')}</ol><p>${instruction}</p></section>`;
}
export function creditView(s){
 const dayFmt=new Intl.DateTimeFormat('zh-CN',{month:'numeric',day:'numeric'});
 const logs=s.logs.slice().reverse();
 const days=Array.from({length:7},(_,i)=>{const day=new Date();day.setDate(day.getDate()-6+i);day.setHours(23,59,59,999);const balance=logs.filter(e=>e.at<=day.getTime()).at(-1)?.balance??60;return {label:dayFmt.format(day),score:balance};});
 const bottom=Math.max(0,Math.floor((Math.min(...days.map(d=>d.score))-5)/10)*10),top=Math.min(100,Math.ceil((Math.max(...days.map(d=>d.score))+5)/10)*10);
 const dots=days.map((d,i)=>[39+i*48,12+(top-d.score)*65/(top-bottom)]);
 const coords=dots.map(p=>p.join(',')).join(' ');
 const change=days.at(-1).score-days[0].score;
 const next=s.credit>=90?'已达到最高信用等级':`距${s.credit>=75?'信用优秀':s.credit>=60?'信用良好':'信用新星'}还差 ${(s.credit>=75?90:s.credit>=60?75:60)-s.credit} 分`;
 return `<section class="creditboard"><div class="creditscore"><div class="scorering" role="img" aria-label="当前信用 ${s.credit} 分，满分 100"><svg viewBox="0 0 110 110" aria-hidden="true"><circle cx="55" cy="55" r="47" fill="none" stroke="#47776d" stroke-width="6"/><circle cx="55" cy="55" r="47" fill="none" stroke="#aee3bd" stroke-width="6" stroke-linecap="round" pathLength="100" stroke-dasharray="${s.credit} 100" transform="rotate(-90 55 55)"/></svg><span><b>${s.credit}</b><small>满分 100</small></span></div><div><span class="creditlabel">${icon('shield',16)} 校园信用</span><h2>${level(s.credit)}</h2><p>${next}</p></div></div>
 <div class="credittrend"><div class="secthead"><h3>近七天信用走势</h3><span>${change===0?'持平':(change>0?'+':'')+change+' 分'}</span></div><svg viewBox="0 0 353 99" role="img" aria-label="${days.map(d=>d.label+' '+d.score+'分').join('，')}"><g stroke="#dae6df" stroke-dasharray="3 4"><path d="M39 12h288M39 77h288"/></g><g class="axistext"><text x="4" y="16">${top}</text><text x="4" y="80">${bottom}</text><text x="39" y="96">${days[0].label}</text><text x="327" y="96" text-anchor="end">今天</text></g><polygon points="39,77 ${coords} 327,77" fill="#e1f2e8" opacity=".8"/><polyline points="${coords}" fill="none" stroke="#087f70" stroke-width="3" stroke-linejoin="round"/>${dots.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="3.2" fill="#fff" stroke="#087f70" stroke-width="2"><title>${days[i].label}：${days[i].score} 分</title></circle>`).join('')}</svg></div></section>`;
}
export function quickForm(){
 return `<form id="assistantForm" class="panel quickform"><div class="secthead"><h2>${icon('spark',20)} AI 一句话发单</h2><span class="rulelabel">本地规则解析</span></div><label for="naturalRequest">描述你的跑腿需求</label><textarea id="naturalRequest" name="request" required minlength="4" maxlength="500" rows="2" placeholder="例如：从北门取快递送到知新楼，1小时内，悬赏5元。"></textarea><div class="quickactions"><button class="textbtn" type="button" data-a="example">试用示例</button><button class="primary">填入任务表单</button></div><div class="formerror" role="alert"></div></form>`;
}

