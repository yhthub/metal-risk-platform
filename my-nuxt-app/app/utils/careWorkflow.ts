import type { ReviewDraft } from './clinicalDraft'

export type TaskState = 'open' | 'active' | 'review' | 'followup' | 'done'
export type Outcome = 'verified' | 'scheduled' | 'pending'
export type Change = 'claim' | 'record' | 'approve' | 'return'
export interface CareEvent {
  action: Change
  result: Outcome | null
  date: string | null
  state: TaskState
  at: string
  role: string
}
export interface CareTask {
  id: string
  title: string
  value: string
  priority: 'high' | 'normal'
  role: string
  due: string
  source: string
  reason: string
  instruction: string
  verifyLabel: string
  acceptance?: string
  state: TaskState
  version: number
  result: Outcome | null
  date: string | null
  events: CareEvent[]
}
export type Board = { revision:number; today:string; tasks:CareTask[] }
export type CareUpdate = { action:Change; result?:Outcome; date?:string }
export const stateName = {open:'待接收', active:'处理中', review:'待复核', followup:'待追踪', done:'已完成'} as const
export const actionName = {claim:'接收任务', record:'提交登记', approve:'通过复核', return:'退回补充'} as const
function calendarDay(day:unknown):day is string {
  return typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(Date.parse(day))
    &&new Date(day).toISOString().slice(0,10)===day
}
const catalog=new Set(['P-009','P-024','P-012','P-017','G01','P-032','P-014'])
const outcomes=new Set(['verified','scheduled','pending'])
export function validBoard(board:Board):boolean{
  if(!board||!Number.isSafeInteger(board.revision)||board.revision<1||!calendarDay(board.today)||
    !Array.isArray(board.tasks)||board.tasks.length!==catalog.size)return false
  const unique=new Set<string>()
  for(const row of board.tasks){
    if(!row||!catalog.has(row.id)||unique.has(row.id)||!Object.hasOwn(stateName,row.state)||
      !['normal','high'].includes(row.priority)||
      ![row.title,row.value,row.role,row.due,row.source,row.reason,row.instruction,row.verifyLabel].every(v=>typeof v==='string'&&v.trim())||
      !Number.isSafeInteger(row.version)||row.version<1||row.version>board.revision||!Array.isArray(row.events))return false
    unique.add(row.id)
    let state:TaskState='open', result:Outcome|null=null, date:string|null=null
    for(const event of row.events){
      if(!event||!Object.hasOwn(actionName,event.action)||typeof event.at!=='string'||!Number.isFinite(Date.parse(event.at))||
        typeof event.role!=='string'||!event.role.trim())return false
      if(event.action==='claim'&&state==='open')state='active'
      else if(event.action==='record'&&(state==='active'||state==='followup')){
        if(!event.result||!outcomes.has(event.result)||(event.result==='scheduled'?!calendarDay(event.date):event.date!==null))return false
        result=event.result;date=event.date;state='review'
      }else if(state==='review'&&(event.action==='return'||event.action==='approve')){
        state=event.action==='return'?'active':result==='verified'?'done':'followup'
      }else return false
      if(state!==event.state||date!==event.date||result!==event.result)return false
      if(event.action==='return'){date=null;result=null}
    }
    if(row.state!==state||row.result!==result||row.date!==date)return false
  }
  return true
}
export const resultText = (result:Outcome|null, task:CareTask, date:string|null) =>
  result === 'verified' ? task.verifyLabel : result === 'scheduled' ? '已预约 · ' + date : result === 'pending' ? '资料未齐，继续追踪' : ''
export function taskCounts(tasks:CareTask[]) {
  const counts = {open:0, active:0, review:0, followup:0, done:0, priority:0}
  for (const task of tasks) {
    counts[task.state]++
    if (task.priority === 'high' && task.state !== 'done') counts.priority++
  }
  return counts
}
export function findTasks(tasks:CareTask[], query:string, state:TaskState|'all', first:boolean) {
  const key = query.toLowerCase().replace(/[\s-]/g, '')
  return tasks.filter(t => (state === 'all' || state === t.state) &&
    (!first || t.priority === 'high' && t.state !== 'done') &&
    [t.id,t.title,t.role,t.due].some(x => x.toLowerCase().replace(/[\s-]/g,'').includes(key)))
}
export function actionTime(iso:string) {
  return new Intl.DateTimeFormat('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false,timeZone:'Asia/Shanghai'}).format(new Date(iso))
}
export function lastDay(start:string) {
  return new Date(Date.parse(start+'T00:00:00Z')+365*86400000).toISOString().slice(0,10)
}
export function handoverRows(tasks:CareTask[]) {
  return [['演练任务编号','事项','状态','责任岗位','建议时限','接续工作','登记结果','最近操作时间（北京时间）'],...tasks.map(t=>[
    t.id,t.title,stateName[t.state],t.state==='review'?'复核岗':t.role,t.due,t.state==='done'?'已复核':t.instruction,
    resultText(t.result,t,t.date), t.events.length?actionTime(t.events[t.events.length-1]!.at):'尚无操作'
  ])]
}
export function handoverCsv(tasks:CareTask[], ref?:string) {
  // Server-controlled labels only, with spreadsheet formula neutralization as an extra precaution.
  const quote = (value:string) => '"' + (/^\s*[=+@-]/.test(value) ? "'" : '') + value.replace(/"/g,'""') + '"'
  const rows = handoverRows(tasks)
  if (ref) rows.forEach((row,i)=>row.unshift(i===0?'本次交接编号':ref))
  return '\uFEFF'+rows.map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n'
}

export function beijingDay(now:Date){
  return new Date(now.getTime()+8*3600000).toISOString().slice(0,10)
}

// Current analysis stays in tab memory. Only a new, non-identifying handoff code is exported.
// The persistent G01 rehearsal has a different roster and uses server-side transitions.
export function draftBoard(draft:ReviewDraft, now:Date):Board {
  if(draft.urgent) throw Error('请立即联系急救人员，常规随访登记暂停。')
  const tasks=draft.actions.map((a,i):CareTask=>({
    id:'T-0'+(i+1),title:a.title,priority:i===0||a.when.startsWith('立即')?'high':'normal',role:a.owner,
    due:a.when,source:'本次建议书第 '+(i+1)+' 项',reason:a.reason,instruction:a.steps,
    value:'',acceptance:a.check,verifyLabel:'已按上述要求逐项核验，材料齐全',
    state:'open',result:null,date:null,version:1,events:[]
  }))
  return {today:beijingDay(now),revision:1,tasks}
}

export function advanceDraft(board:Board, task:CareTask, cmd:CareUpdate, now:Date):Board {
  const current=board.tasks.find(t=>t.id===task.id)
  const legal:Record<TaskState,Change[]>={
    open:['claim'],active:['record'],review:['approve','return'],followup:['record'],done:[]
  }
  if(!current||current.version!==task.version||!legal[current.state].includes(cmd.action))
    throw Error('状态已变化，请重新核对任务。')
  const today=beijingDay(now)
  const record=cmd.action==='record'
  if(record && !['pending','verified','scheduled'].includes(cmd.result||'') ||
    !record && (cmd.result!==undefined||cmd.date!==undefined)) throw Error('请核对本次登记结果。')
  if(cmd.result==='scheduled'){
    if(!cmd.date||!/^\d{4}-\d{2}-\d{2}$/.test(cmd.date)||cmd.date<today||cmd.date>lastDay(today)||
        !Number.isFinite(Date.parse(cmd.date))||new Date(cmd.date).toISOString().slice(0,10)!==cmd.date)
      throw Error('请在今天起 365 天内选择有效预约日期。')
  }else if(cmd.date!==undefined)throw Error('仅预约时填写日期。')
  const result=record?cmd.result!:current.result
  const date=record?cmd.date??null:current.date
  const state:TaskState=cmd.action==='record'?'review':cmd.action==='approve'?
    (result==='verified'?'done':'followup'):'active'
  const event:CareEvent={action:cmd.action,at:now.toISOString(),result,date,state,
    role:current.state==='review'?'复核岗':current.role}
  const updated={...current,version:board.revision+1,events:[...current.events,event],
    result:state==='active'?null:result,date:state==='active'?null:date,state}
  return {today,revision:updated.version,tasks:board.tasks.map(t=>t===current?updated:t)}
}
