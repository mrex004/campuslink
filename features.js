import {FREE_POINTS} from './model.js';
import {icon} from './art.js';
import {diagram,mapCaption,formatDistance} from './campus.js';
export const safe=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function routeResults(plan,matches,selectedId){
 if(!plan)return '';
 const chosen=matches.find(m=>m.task.id===selectedId)||matches[0];
 return `<section class="panel routeplanner"><div>${diagram(plan,chosen)}<div class="mapkey"><span>原步行路线</span>${chosen?'<span>接单后路线</span>':''}</div>${mapCaption()}</div><div class="routeguide"><span class="verified">${icon('route',15)} 校园步行示意</span><h2>${safe(plan.from)} 至 ${safe(plan.to)}</h2><p>直接步行约 ${formatDistance(plan.metres)} · ${plan.direct} 分钟。按先取后送计算，额外耗时含 2 分钟交接。</p>${chosen?`<label>对比接单路线<select id="mapTask">${matches.map(m=>`<option value="${safe(m.task.id)}" ${m===chosen?'selected':''}>${safe(m.task.title)}</option>`).join('')}</select></label><div class="matchmetrics"><b>${chosen.fit}% 顺路</b><b>额外约 ${chosen.extra} 分钟</b><b>${chosen.task.fee?'¥'+chosen.task.fee/100:FREE_POINTS+' 互助积分'}</b></div><p>先到${safe(chosen.task.from)}取件，再到${safe(chosen.task.to)}交付。</p><button class="textbtn" data-a="task" data-id="${safe(chosen.task.id)}">查看此任务</button>`:'<p>当前路线上暂无可在截止时间前送达的匹配任务。</p>'}</div></section>`;
}
export function plannerBadge(m){return m?`<span class="matchbadge">${icon('route',14)} ${m.fit}% 顺路 · 额外 ${m.extra} 分钟</span>`:'';}

export function privacyPanel(t,role){
 const owner=t.owner===role,live=['active','check'].includes(t.state);
 const canRead=owner||live&&t.runner===role;
 return `<section class="guardpanel"><h4>${icon('shield',17)} 履约保障</h4>${t.privateNote?`<p><b>私密交接信息</b> ${canRead?safe(t.privateNote):'已隐藏，仅向发布者及履约中的接单者展示。'}</p>`:''}
 ${t.state==='active'?(owner?`<p>请在收到物品或服务后，把交付码告诉接单者。</p><strong class="deliverycode">${safe(t.handoffCode)}</strong>`:'<p>交付时向发布者索取六位确认码，核验后方可提交完成。</p>'):t.state==='open'?'<p>接单后生成交付码，交接时由发布者提供。</p>':t.codeVerified?'<p>交付码已核验。</p>':t.state==='check'?'<p>本单已在旧版本提交交付，可继续确认。</p>':''}
 ${t.issue?`<p class="issue"><b>${t.issue.open?'异常待处理':'异常已处理'}</b> · ${safe(t.issue.body)}${t.issue.result?' · '+safe(t.issue.result):''}</p>`:''}
 ${t.cancellation?.verdict==='pending'?'<p>无故取消待另一方核实，当前尚未扣分。</p>':''}</section>`;
}
export function actionForm(mode,t,back){
 const wrap=(id,fields,button)=>`<form id="${id}" class="stackform confirmpane">${fields}<div class="formerror" role="alert"></div><div class="actions"><button class="primary">${button}</button>${back}</div></form>`;
 if(mode==='submit')return wrap('handoffForm','<label>六位交付确认码<input name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autocomplete="off" placeholder="请输入发布者提供的交付码"></label>','核验并提交');
 if(mode==='report'||mode==='resolve'){const report=mode==='report';return wrap(report?'issueForm':'resolveForm',`<label>${report?'遇到了什么问题？':'问题是如何解决的？'}<textarea name="${report?'body':'result'}" minlength="2" maxlength="180" required></textarea></label><p>${report?'提交后通知对方，处理完成前暂停交付和结算。':'提交处理结果后，订单恢复原履约阶段。'}</p>`,report?'提交异常反馈':'确认处理完成');}
 if(mode==='cancel'&&t.state==='active')return wrap('cancelForm','<label>取消原因<select name="reason"><option value="agreed">有合理原因或双方已协商</option><option value="unjustified">本人无故取消，提交对方核实</option></select></label><p>订单取消后保留记录。仅经对方确认的无故取消会扣 5 分。</p>','确认取消订单');
 if(mode==='penalty')return wrap('penaltyForm','<label>核实结果<select name="verdict"><option value="waived">有合理原因，免于扣分</option><option value="confirmed">确认对方无故取消，扣 5 分</option></select></label>','提交核实结果');
 return '';
}

