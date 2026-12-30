import type {CareTask, TaskState} from './careWorkflow'

type Bucket = 'overdue'|'today'|'returned'|'review'|'missing'|'ongoing'|'booked'
const labels:Record<Bucket,string> = {
  overdue:'预约已过期',today:'今日预约',returned:'退回待补充',review:'等待复核',
  missing:'资料待补齐',ongoing:'待处理',booked:'后续预约',
}
const order:Bucket[] = ['overdue','today','returned','review','missing','ongoing','booked']

// Every outstanding task belongs to exactly one queue. A booking is effective only
// after review. Count tasks once even if the record is corrected several times.
function queueKey(t:CareTask, today:string):Bucket {
  if(t.state==='review')return 'review'
  if(t.state==='active'&&t.events.at(-1)?.action==='return')return 'returned'
  if(t.state==='followup'){
    if(t.result==='scheduled'&&t.date)
      return t.date<today?'overdue':t.date===today?'today':'booked'
    return 'missing'
  }
  return 'ongoing'
}

export function summarizeCare(tasks:CareTask[], today:string){
  const outstanding=tasks.filter(t=>t.state!=='done')
  const counts:Record<TaskState,number>={open:0,active:0,review:0,followup:0,done:0}
  for(const t of tasks)counts[t.state]++
  const queues=order.map(key=>{
    const items=outstanding.filter(t=>queueKey(t,today)===key).sort((a,b)=>
      (a.date||'').localeCompare(b.date||'')||Number(b.priority==='high')-Number(a.priority==='high'))
    return {key,label:labels[key],items}
  }).filter(q=>q.items.length)
  const returned=tasks.filter(t=>t.events.some(e=>e.action==='return')).length
  const submitted=tasks.filter(t=>t.events.some(e=>e.action==='record')).length
  const attended=tasks.length-counts.open
  const stages=[
    {label:'已接收',value:attended},
    {label:'已提交过登记',value:submitted},
    {label:'已复核完成',value:counts.done},
  ]
  const pendingPriority=outstanding.filter(t=>t.priority==='high').length
  return {queues,returned,stages,counts,pendingPriority,total:tasks.length,remaining:outstanding.length}
}
