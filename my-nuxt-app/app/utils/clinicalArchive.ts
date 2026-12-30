import type { Pressure } from './hypertensionFollowup'

export const stations={A:'卸灰与换袋',B:'转运',C:'检修与清洁'} as const
export const measures=[
  ['收缩压','mmHg'],['舒张压','mmHg'],['尿酸','mg/dL'],['总胆固醇','mg/dL'],
  ['丙氨酸氨基转移酶','U/L'],['天冬氨酸氨基转移酶','U/L'],['谷氨酰转移酶','U/L'],
] as const
export interface ArchiveRow {
  id:string
  job:string
  age:number
  sex:string
  bmi:number
  metals:(number|null)[]
  values:number[][]
  rank:number|null
  score:number|null
  screening:(number[]|null)[]|null
}
export type VisitIndex = Record<string,readonly (Pressure|null)[]>
export const statusText={known:'既往确诊',recent:'本期确诊',waiting:'诊断待核',excluded:'复核排除',screen:'常规筛查'}
export const outcomeText={controlled:'达标',uncontrolled:'未达标',missing:'缺测',waiting:'待核实',outside:'不适用'}
export type Grade = keyof typeof outcomeText
export function pressure(p:readonly number[]|null) {
  return p ? p.join('/') : '缺测'
}
export function buildRegistry(rows:ArchiveRow[], visits:VisitIndex){
  return rows.map(row=>{
    const trajectory=visits[row.id]
    const first=row.screening
    // Recorded medical decisions from the synthetic report, never inferred from BP or model values.
    const status:keyof typeof statusText=trajectory?'known': row.id==='P-012'?'waiting':row.id==='P-020'?'excluded'
      :['P-014','P-025'].includes(row.id)?'recent':'screen'
    const start=trajectory?.[0] || first?.[0] || null
    const end=trajectory ? trajectory[4] : first?.[2]
    const grade:Grade=status==='waiting'?'waiting': status!=='known' && status!=='recent'?'outside'
      : !end?'missing':end[0]!<130 && end[1]!<80?'controlled':'uncontrolled'
    return {...row,station:stations[row.job as keyof typeof stations],start, end:end??null,
      status,grade,flag:row.score!==null&&row.score>=80}
  })
}
export type ArchivePerson=ReturnType<typeof buildRegistry>[number]
export function filterArchive(rows:ArchivePerson[],query:string,job:string,category:string,sort:string){
  const code=query.trim().toUpperCase().replace(/[\s-]/g,'')
  const subset=rows.filter(r=>(!job||job===r.job)&&(!code||r.id.replace('-','').includes(code))
    &&(!category|| (category==='flag'?r.flag:category==='unscored'?r.rank===null
      :category==='tracked'?['known','recent'].includes(r.status)
      :category==='review'?['missing','uncontrolled','waiting'].includes(r.grade)
      :category===r.status || category===r.grade)))
  if(sort==='score')subset.sort((a,b)=>(b.score??-1)-(a.score??-1))
  else if(sort==='sbp')subset.sort((a,b)=>(b.start?.[0]??-1)-(a.start?.[0]??-1))
  return subset
}
export function cohortTotals(rows:ArchivePerson[]) {
  const assessed=rows.filter(t=>t.score!==null)
  const count=(label:Grade)=>rows.filter(r=>r.grade===label).length
  const avg=(i:number)=>assessed.length?assessed.reduce((s,p)=>s+p.values[i]![0]!,0)/assessed.length:null
  return { n:rows.length,scored:assessed.length,alerts:assessed.filter(t=>t.flag).length,
    followup:count('uncontrolled')+count('missing')+count('waiting'),
    controlled:count('controlled'),uncontrolled:count('uncontrolled'),missing:count('missing'),waiting:count('waiting'),
    sbp:avg(0),dbp:avg(1)}
}
