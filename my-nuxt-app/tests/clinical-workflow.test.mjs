import assert from 'node:assert/strict'
import {summarizeCare} from '../app/utils/careQuality.ts'
import {test} from 'node:test'
import {
  draftBoard,advanceDraft,taskCounts,findTasks,handoverCsv,validBoard,
  lastDay,beijingDay
} from '../app/utils/careWorkflow.ts'
import {createClinicalDraft,individualStatus,groupStatus,exposureStatus} from '../app/utils/clinicalDraft.ts'
import {hypertensionEvidence} from '../app/utils/hypertensionEvidence.ts'

const now=new Date('2026-12-29T16:42:00Z')
const subject='DEMO-SYNTHETIC-001'
function draft(bp='unknown',exposure='unknown',record,mode='individual'){
  return createClinicalDraft({mode,subject,origin:'合成测试',sourceDate:'2026-12-30',version:'test',
    estimates:'模型均值 186/113',analysis:'仅模型值',quality:'仅供校验',skipped:0,warnings:0,record},{bp,exposure})
}
const reading={kind:'clinic',summary:'测量摘要',detail:'测量记录',raised:1,missing:0,severe:false}

test('所有补充资料组合均有可核查的措施、复核要求、责任岗位及来源',()=>{
  for (const [mode,options] of [['individual',individualStatus],['batch',groupStatus]]){
    for(const bp of Object.keys(options)){
      for(const e of Object.keys(exposureStatus)){
        const data=draft(bp,e,undefined,mode)
        assert.ok(data.actions.length>0)
        assert.deepEqual(data.references,[...new Set(data.actions.flatMap(a=>a.refs))])
        for(const a of data.actions){
          for(const f of ['reason','steps','title','check','owner','when'])assert.ok(a[f]?.length)
          assert.ok(a.refs.length)
          for(const ref of a.refs)assert.match(hypertensionEvidence[ref].url,/^https:\/\//)
        }
        if(e==='failure'&&!data.urgent)assert.match(data.actions[0].title,/隔离/)
      }
    }
  }
})
test('估计值不触发急症分流，补充急症或单次显著升高时暂停常规登记',()=>{
  assert.equal(draft().urgent,false)
  for(const plan of [draft('urgent'),draft('known','failure',{...reading,severe:true})]){
    assert.equal(plan.urgent,true)
    assert.match(plan.actions[0].steps,/120/)
    assert.throws(()=>draftBoard(plan,now))
    assert.ok(!plan.actions.find(a=>a.title.includes('既往诊断')))
  }
})
test('群体单次升高首列核查，既不按均值抵消，也不将全体标为急症',()=>{
  const team=draft('tracked','failure',{...reading,kind:'survey',raised:0,severeCount:1,severe:true},'batch')
  assert.equal(team.urgent,false)
  assert.match(team.actions[0].title,/优先核查单次/)
  assert.match(team.actions[0].reason,/1 名成人/)
  assert.ok(team.actions.some(a=>a.title.includes('隔离')))
  assert.deepEqual(draftBoard(team,now).tasks.slice(0,2).map(t=>t.priority),['high','high'])
})
test('执行进度只按任务计一次，未复核的预约不算已完成，退回修正保留历史',()=>{
  let board=draftBoard(draft('known','dust'),now)
  const summarize=()=>summarizeCare(board.tasks,beijingDay(now))
  const step=cmd=>board=advanceDraft(board,board.tasks[0],cmd,now)
  const group=k=>summarize().queues.find(q=>q.key===k)?.items.length||0
  step({action:'claim'})
  step({action:'record',result:'scheduled',date:board.today})
  assert.equal(group('today'),0)
  assert.equal(group('review'),1)
  step({action:'approve'})
  assert.equal(group('today'),1)
  assert.equal(summarizeCare(board.tasks,lastDay(board.today)).queues[0].key,'overdue')
  assert.equal(summarize().counts.done,0)
  step({action:'record',result:'verified'})
  step({action:'return'})
  assert.equal(group('returned'),1)
  step({action:'record',result:'verified'})
  step({action:'approve'})
  assert.deepEqual(summarize().stages.map(s=>s.value),[1,1,1])
  assert.equal(summarize().returned,1)
  assert.equal(group('returned'),0)
  assert.equal(summarize().queues.flatMap(q=>q.items).length,board.tasks.length-1)
})
test('异类状态、错配范围和原型属性一律拒绝',()=>{
  assert.throws(()=>draft('review'))
  assert.throws(()=>draft('known','dust',undefined,'batch'))
  assert.throws(()=>draft('unknown','unknown',reading,'batch'))
  assert.throws(()=>draft('unknown','unknown',{...reading,kind:'survey'}))
  assert.throws(()=>draft('toString'))
  assert.throws(()=>draft('first','__proto__'))
})
test('个人以测量场景区分动作，群体按原表的实际复核人数布置工作',()=>{
  assert.match(draft('unknown','dust',reading).actions[0].title,/诊室血压升高/)
  assert.match(draft('unknown','dust',{...reading,kind:'occupational'}).actions[0].title,/职业健康检查/)
  const team=draft('unknown','unknown',{...reading,kind:'survey',raised:6},'batch')
  assert.match(team.actions[0].steps,/6 人/)
  assert.equal(team.references.includes('guide'),true)
})
test('交接任务按处置生成，不含原始编号和模型估计值，导出具备表格公式防护',()=>{
  const plan=draft('known','dust')
  const {tasks}=draftBoard(plan,now)
  assert.deepEqual(tasks.map(t=>t.title),plan.actions.map(a=>a.title))
  assert.equal(taskCounts(tasks).priority,1)
  assert.equal(findTasks(tasks,'t 03','open',false)[0].id,'T-03')
  assert.equal(findTasks(tasks,'主管医师','open',true).length,1)
  const csv=handoverCsv([{...tasks[0],role:'=1+"a"'}],'R-TEST')
  assert.ok(csv.startsWith('\uFEFF'))
  assert.ok(csv.includes("'=1+\"\"a\"\""))
  assert.ok(csv.includes('R-TEST'))
  for(const v of [subject,plan.estimates,'P-017'])assert.ok(!csv.includes(v))
})
test('预约通过复核仍需追踪；退回保留旧登记，重新核验后才完成',()=>{
  let board=draftBoard(draft(),now)
  const update=(action,extra={})=>board=advanceDraft(board,board.tasks[0],{action,...extra},now)
  const first=board.tasks[0]
  update('claim')
  assert.throws(()=>advanceDraft(board,first,{action:'record',result:'pending'},now))
  update('record',{result:'scheduled',date:'2027-01-01'})
  update('approve')
  assert.equal(board.tasks[0].state,'followup')
  update('record',{result:'pending'})
  update('return')
  assert.equal(board.tasks[0].state,'active')
  assert.equal(board.tasks[0].events.at(-1).result,'pending')
  assert.equal(board.tasks[0].result,null)
  update('record',{result:'verified'})
  update('approve')
  assert.equal(taskCounts(board.tasks).done,1)
  assert.throws(()=>update('approve'))
  assert.throws(()=>update('record',{result:'verified'}))
})
test('以北京时间校验预约日期、闰日、越界及额外字段',()=>{
  const b=draftBoard(draft(),now)
  const first=advanceDraft(b,b.tasks[0],{action:'claim'},now)
  assert.equal(beijingDay(now),'2026-12-30')
  assert.equal(lastDay(first.today),'2027-12-30')
  for(const date of ['2026-12-29','2027-02-29','2027-12-31','','invalid']){
    assert.throws(()=>advanceDraft(first,first.tasks[0],{action:'record',result:'scheduled',date},now))
  }
  assert.throws(()=>advanceDraft(first,first.tasks[0],{action:'record',result:'pending',date:first.today},now))
  assert.throws(()=>advanceDraft(first,first.tasks[0],{action:'approve'},now))
})
test('服务端档案响应按事件逐步复核，拒绝缺失岗位、对象重复及直接标记完成',()=>{
  const init=draftBoard(draft(),now)
  const board={...init,tasks:['P-009','P-024','P-012','P-017','G01','P-032','P-014'].map(id=>({...init.tasks[0],id,value:'复核'}))}
  assert.ok(validBoard(board))
  const claimed=advanceDraft(board,board.tasks[1],{action:'claim'},now)
  assert.ok(validBoard(claimed))
  for(const patch of [{role:null},{state:'done'},{id:'P-017'},{version:7},{events:[{action:'approve'}]}]){
    assert.ok(!validBoard({...claimed,tasks:[{...claimed.tasks[0],...patch},...claimed.tasks.slice(1)]}))
  }
})
