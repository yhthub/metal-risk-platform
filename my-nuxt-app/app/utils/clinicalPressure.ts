export type Setting='none'|'clinic'|'occupational'
export type Reading={s:string;d:string}
export interface Visit {setting:Setting;day:string;readings:[Reading,Reading,Reading]}
export type RecordReview={
  kind:'clinic'|'occupational'|'survey'
  summary:string
  detail:string
  raised:number
  missing:number
  severe:boolean
  severeCount?:number|null
}
export interface VisitCheck {third:boolean;error:string;record:RecordReview|null;severe:boolean}
export function blankVisit():Visit{
  return {setting:'none',day:'',readings:[{s:'',d:''},{s:'',d:''},{s:'',d:''}]}
}

function readPair(row:Reading){
  if(!/^[1-9]\d{0,2}$/.test(row.s)||!/^[1-9]\d{0,2}$/.test(row.d))return null
  const s=Number(row.s),d=Number(row.d)
  if(s<=d)return null
  return {s,d}
}
function signal(row:Reading){
  return /^\d+$/.test(row.s)&&Number(row.s)>=180 || /^\d+$/.test(row.d)&&Number(row.d)>=110
}
export function thirdRequired(visit:Visit){
  if(visit.setting==='none')return false
  const a=readPair(visit.readings[0]),b=readPair(visit.readings[1])
  if(!a||!b)return false
  const delta=Math.max(Math.abs(a.s-b.s),Math.abs(a.d-b.d))
  // WS/T 872—2025 §5 uses >10, GBZ 188—2025 B.2.2.1 d) specifies “10 mmHg 以上”.
  return visit.setting==='clinic'?delta>10:delta>=10
}
export function checkVisit(visit:Visit,today:string):VisitCheck{
  if(visit.setting==='none')return {third:false,error:'',record:null,severe:false}
  const third=thirdRequired(visit)
  const rows=visit.readings.slice(0,third?3:2)
  // A correction to the first two readings must never hide a previous safety signal.
  const severe=visit.readings.some(signal)
  const extra=visit.readings[2]
  const additional=!third&&!!(extra.s||extra.d)
  const invalid=(error:string):VisitCheck=>({third,severe,error,record:null})
  if(visit.setting!=='clinic'&&visit.setting!=='occupational')return invalid('请选择测量场景。')
  const day=visit.day
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(Date.parse(day))||new Date(day).toISOString().slice(0,10)!==day||day>today)
    return invalid('请核实测量日期，不能晚于今天。')
  const pairs=rows.map(readPair)
  if(!pairs[0]||!pairs[1])return invalid('请按原记录填写两组正整数，收缩压须高于舒张压。')
  if(third&&!pairs[2])return invalid('两次读数的差值达到加测条件，请补充第 3 次记录。')
  if(additional&&!readPair(extra))return invalid('请核对已录入的第 3 次读数，或确认该次为误录后清除。')
  const clinic=visit.setting==='clinic'
  const used=third&&clinic?pairs.slice(1):pairs
  const mean=(key:'s'|'d')=>used.reduce((sum,p)=>sum+p![key],0)/used.length
  const s=mean('s'),d=mean('d')
  const describe=(v:number)=>Number(v.toFixed(1)).toString()
  const rule=third?(clinic?'取后两次均值':'取三次均值'):'取两次均值'
  const summary=(clinic?'基层诊室':'职业健康检查')+'　'+day+'　'+describe(s)+'/'+describe(d)+' mmHg'
  const detail='原始读数 '+rows.map(pair=>pair.s+'/'+pair.d).join('、')+' mmHg，'+rule+'。'+
    (additional?'另记第 3 次 '+extra.s+'/'+extra.d+' mmHg，未计入均值，保留供核查。':'')
  return {third,severe,error:'',record:{kind:visit.setting,summary,detail,severe,
    raised:clinic&&(s>=140||d>=90)?1:0,missing:0}}
}

export type Screening={
  file_id:string;available:boolean;total:number;adult:number;measured:number;insufficient:number
  age_unknown:number|null;severe_count:number|null
  raised:number;mean_sbp:number|null;mean_dbp:number|null
}
// Only accept a matched response with consistent denominators. Missing values stay unknown.
export function reviewScreening(raw:Screening,id:string,total:number):RecordReview|null{
  if(raw?.file_id!==id||raw.available!==true||raw.total!==total||!Number.isSafeInteger(total)||total<1)return null
  const {adult,measured,insufficient,raised,mean_sbp:s,mean_dbp:d}=raw
  if([adult,measured,insufficient,raised].some(n=>!Number.isSafeInteger(n)||n<0)||
    adult>total||measured+insufficient!==adult||raised>measured)return null
  if(measured ? !(typeof s==='number'&&typeof d==='number'&&s>=50&&s<=300&&d>=30&&d<=200)
    :s!==null||d!==null)return null
  const single=raw.severe_count??null, unknown=raw.age_unknown??null
  if(single!==null&&(!Number.isSafeInteger(single)||single<0||single>adult)||
    unknown!==null&&(!Number.isSafeInteger(unknown)||unknown<0||unknown>total-adult))return null
  const ageNote=adult===total?'':unknown===null?'另有 '+(total-adult)+' 人未列入成人统计。':
    '未满 18 岁 '+(total-adult-unknown)+' 人，年龄未知 '+unknown+' 人。'
  const singleNote=single===null?'单次明显升高人数待核。':
    '成人单次收缩压 ≥180 或舒张压 ≥110 mmHg 共 '+single+' 人（含读数不足者）。'
  const summary='原表可评估 '+measured+' / '+adult+' 名成人'+(measured?'，均值 '+s!.toFixed(2)+'/'+d!.toFixed(2)+' mmHg':'')
  const detail='成人中读数不足 '+insufficient+' 人。'+(measured?'有效记录中 '+raised+' 人收缩压均值 ≥140 或舒张压均值 ≥90 mmHg。':'')+singleNote+ageNote
  return {kind:'survey',summary,detail,raised,missing:insufficient,severe:!!single,severeCount:single}
}
