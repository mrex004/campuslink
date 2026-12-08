import {survey} from './campus-survey.js';
const tokens=/((?:快递取件码|快递码|取件码|提货码|取餐码|取货码|柜门密码|开柜码|验证码|提取码|快递柜码|联系电话|手机号|手机号码|联系方式|电话)\s*[为是：:=]?\s*)([A-Za-z0-9][A-Za-z0-9-]{2,21})|(?<!\d)1[3-9]\d{9}(?!\d)|(?<!\d)\d{1,3}-\d{1,4}-\d{2,5}(?!\d)|(?<![\d:.])\d{5,8}(?![\d.])/g;
export function protectText(text){
 const notes=[];
 const clean=String(text||'').replace(tokens,(whole,label)=>{notes.push(whole);return (label?.trim()||'隐私信息')+'〔履约时可见〕';});
 return {clean,notes};
}
const synonyms={'中心校区图书馆':['中心图书馆','图书馆'],'学生宿舍6号楼':['6号宿舍楼','6号楼','六号楼'],'齐园餐厅':['齐园食堂','齐园'],'知新楼':['知新楼A座'],'邵逸夫科学馆':['科学馆'],'中心校区体育场':['田径场','体育场'],'理综楼':['理科综合楼']};
const aliases=survey.places.map(({name})=>[name,...(synonyms[name]||[])]);
const types=[['print',/打印|装订|复印/],['parcel',/快递|包裹|驿站代取/],['meal',/带饭|餐厅|食堂|早餐|午餐|晚餐|奶茶|豆浆|咖啡/],['delivery',/代送|送书|带书|送到|送至|转交|水杯/],['other',/互助|借|帮忙搬/]];
const digits='零一二三四五六七八九';
const numPattern='[零一二两三四五六七八九十百\\d]+';
function number(word){
 if(/^\d+$/.test(word))return Number(word);
 let total=0,digit=0;
 for(const c of word.replace(/两/g,'二')){if(c==='十'||c==='百'){total+=(digit||1)*(c==='十'?10:100);digit=0;}else digit=digits.indexOf(c);}
 return total+digit;
}
function parseDeadline(s,now){
 const rel=s.match(new RegExp('('+numPattern+'|半)\\s*(分钟|小时|钟头)(?:之?内|以后|后)'));
 if(rel)return now+(rel[1]==='半'?0.5:number(rel[1]))*(rel[2]==='分钟'?60000:3600000);
 const m=s.match(new RegExp('(今天|今日|明天|明早|明晚|明日|后天)?\\s*(凌晨|早上|上午|中午|下午|傍晚|晚上)?\\s*('+numPattern+')(?:[:：](\\d{1,2})|[点时](半|一刻|三刻|'+numPattern+')?分?)'));
 if(!m)return null;
 let h=number(m[3]),min=m[4]?Number(m[4]):m[5]==='半'?30:m[5]==='一刻'?15:m[5]==='三刻'?45:m[5]?number(m[5]):0;
 if(h<12&&(/下午|晚上|傍晚/.test(m[2]||'')||m[1]==='明晚'||(m[2]==='中午'&&h<6)))h+=12;
 if(m[2]==='凌晨'&&h===12)h=0;
 if(h>23||min>59)return null;
 const date=new Date(now);date.setDate(date.getDate()+(m[1]==='后天'?2:m[1]?.startsWith('明')?1:0));date.setHours(h,min,0,0);
 return date.getTime()>now?date.getTime():null;
}
export function parseRequest(raw,now=Date.now()){
 const {clean,notes}=protectText(raw.trim());
 const locationText=clean.replace(/蒋震图书馆/g,"（未收录地点）");
 const hits=[];
 for(const names of aliases){const name=names.find(n=>locationText.includes(n));if(name){const index=locationText.indexOf(name);hits.push({place:names[0],index,prefix:locationText.slice(Math.max(0,index-6),index)});}}
 hits.sort((a,b)=>a.index-b.index);
 const source=hits.find(h=>/(?:从|去|到达|在|前往)\s*$/.test(h.prefix));
 const dest=hits.find(h=>/(?:送到|送至|带到|送往|送回|捎到|送去|带去|交到|送|至)\s*$/.test(h.prefix));
 const from=source?.place||(hits.length>=2?hits.find(h=>h!==dest)?.place:dest?'':hits[0]?.place)||'';
 const to=dest?.place||hits.find(h=>h.place!==from)?.place||'';
 const amount=clean.match(new RegExp('(?:悬赏|报酬|跑腿费|酬谢|辛苦费|奖励|小费)\\s*[为是：:¥￥]?\\s*('+numPattern+'(?:\\.\\d{1,2})?)\\s*(?:元|块)?'));
 const bare=clean.match(new RegExp('('+numPattern+'(?:\\.\\d{1,2})?)\\s*(?:元|块)(?:钱)?(?=\\s*(?:[。！,，；;]|$))'));
 const a=amount||(!/餐费|商品价|原价|代付|货款/.test(clean)?bare:null);
 const fee=/免费|无偿|零元|不要报酬/.test(clean)?0:a?(a[1].includes('.')?Number(a[1]):number(a[1])):null;
 const category=types.find(([,r])=>r.test(clean))?.[0]||'';
 const clauses=clean.split(/[，,。；;！\n]/).map(t=>t.trim()).filter(Boolean);
 const clause=clauses.find(t=>/代取|取.*快递|取.*包裹|打印|帮.*带|帮.*送|借|带.*饭|取.*餐/.test(t))||clauses[0]||'';
 return {category,title:clause.replace(/^(?:可以|请问|麻烦|请)\s*/,'').slice(0,50),description:clean.slice(0,500),from,to,fee,deadline:parseDeadline(clean,now),privateNote:notes.join('；')};
}

