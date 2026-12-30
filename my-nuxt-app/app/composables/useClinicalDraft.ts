import {blankVisit, checkVisit, reviewScreening, type Screening, type RecordReview} from '~/utils/clinicalPressure'
import {screeningFromAnalysis} from '~/utils/cloudScreening'
import { advanceDraft, beijingDay, draftBoard, type Board, type CareTask, type CareUpdate } from '~/utils/careWorkflow'
import { buildCohortWarning } from '~/utils/cohortWarning'
import { participantCode, predictionHasValue } from '~/utils/riskPrediction'
import { createClinicalDraft, type Context, type ReviewInput } from '~/utils/clinicalDraft'

const blank=():Context=>({bp:'unknown',exposure:'unknown'})
const asEstimate=(n:number|undefined|null)=>typeof n==='number'&&Number.isFinite(n)?n.toFixed(2):'暂无'
export function useClinicalDraft(){
  const readAnalysis=String(useRuntimeConfig().public.cloudEdition)==='true' ? useApi().getDatasetAnalysis : null
  const {analysisCompletion,analysisMode,lastResult,cohortResult,batchIntake,cohortWarningThreshold,planReady}=usePredictionState()
  const form=useState('clinical:context',blank)
  const visit=useState('clinical:visit',blankVisit)
  const reading=computed(()=>checkVisit(visit.value,beijingDay(new Date())))
  const aggregate=useState<{ticket:string;state:'loading'|'ready'|'missing'|'failed';record:RecordReview|null}>(
    'clinical:screening',()=>({ticket:'',state:'missing',record:null}))
  const current=useState('clinical:ticket',()=> '')
  const confirmed=useState('clinical:confirmation',()=>false)
  const route=useRoute()
  let viewVersion=0
  const leave=()=>{viewVersion++;failure.value=''}
  watch(()=>route.fullPath,leave,{flush:'sync'})
  onDeactivated(leave)
  onUnmounted(leave)
  const exporting=useState('clinical:busy',()=>false)
  const failure=ref('')
  const ticket=computed(()=>{
    const receipt=analysisCompletion.value
    return planReady.value&&receipt?[receipt.sequence,receipt.completedAt,receipt.inputRevision,receipt.mode,
      receipt.mode==='batch'?cohortWarningThreshold.value:''].join('/'): ''
  })
  function resetForm(){
    confirmed.value=false
    form.value=blank()
    visit.value=blankVisit()
    failure.value=''
  }
  watch(ticket,id=>{if(id!==current.value){resetForm();current.value=id}},{immediate:true,flush:'sync'})
  const screeningId=computed(()=>analysisMode.value==='batch'&&ticket.value?analysisCompletion.value?.fileId:undefined)
  async function loadScreening(retry=false){
    const id=screeningId.value
    const key=ticket.value
    const total=cohortResult.value?.total_records
    if(!id||!total||!key||(!retry&&aggregate.value.ticket===key))return
    confirmed.value=false
    aggregate.value={ticket:key,state:'loading',record:null}
    try{
      let raw:Screening
      if(readAnalysis){
        if(!/^FILE-[0-9a-f]{8}$/.test(id))throw Error()
        const result=await readAnalysis(id)
        if(!result.success)throw Error()
        raw=screeningFromAnalysis(result.data,id,total)
      }else{
        raw=await $fetch<Screening>('/api/care/screening/'+encodeURIComponent(id),{
          credentials:'same-origin',retry:0,timeout:12000,cache:'no-store'
        })
      }
      if(ticket.value!==key||aggregate.value.ticket!==key)return
      const record=reviewScreening(raw,id,total)
      if(!record&&raw?.available!==false)throw Error()
      aggregate.value={ticket:key,state:record?'ready':'missing',record}
    }catch{
      if(ticket.value===key&&aggregate.value.ticket===key)aggregate.value={ticket:key,state:'failed',record:null}
    }
  }
  const screeningState=computed(()=>aggregate.value.ticket===ticket.value?aggregate.value.state:'loading')
  const incomplete=computed(()=>analysisMode.value==='batch'?screeningState.value==='loading':!!reading.value.error)
  watch([form,visit],()=>{confirmed.value=false;failure.value=''},{deep:true,flush:'sync'})
  const input=computed<ReviewInput|null>(()=>{
    const receipt=analysisCompletion.value
    if (!receipt||!ticket.value||ticket.value!==current.value)return null
    const sourceDate=new Date(receipt.completedAt).toLocaleString('zh-CN',{hour12:false,timeZone:'Asia/Shanghai'})
    if (analysisMode.value==='batch' && cohortResult.value){
      const r=cohortResult.value
      const provenance=batchIntake.value?.provenance
      const thresholds=buildCohortWarning(r,cohortWarningThreshold.value)
      const available=thresholds.status!=='INSUFFICIENT_DATA'
      const estimate=(key:string)=>{
        const t=r.summary.find(row=>row.target===key)
        return t?.statistics.n?asEstimate(t.statistics.mean)+' mmHg（'+t.statistics.n+' 人）':'未提供'
      }
      const origin=provenance?.id==='nhanes_2017_2018_risk_demo_20'?'NHANES 2017–2018 公开体验样本'
        :provenance?.kind==='synthetic-cleaned'?'清洗流程合成数据':'本次群体导入数据'
      return {mode:'batch',record:aggregate.value.ticket===ticket.value?aggregate.value.record:null,subject:'本批 '+r.total_records+' 人 · '+receipt.fileId,sourceDate,origin,version:r.model_version,
        estimates:'收缩压估计均值 '+estimate('sbp')+'，舒张压估计均值 '+estimate('dbp'),
        analysis:'模型纳入 '+r.processed_records+' 人，未进入模型 '+r.skipped_records+' 人。共 '+receipt.estimatedCount+' 个有效指标估计值。',
        quality:available?'按本批 '+thresholds.threshold+' 分预警线，'+thresholds.evaluated_count+' 人可评分，其中 '+thresholds.warning_count+' 人达到预警线。分数仅表示批内相对位置。':'本批未形成有效的综合排序，按原始资料核对。',
        skipped:r.skipped_records,warnings:available?thresholds.warning_count:null}
    }
    if (analysisMode.value!=='individual'||!lastResult.value)return null
    const r=lastResult.value
    const estimate=(key:string)=>asEstimate(r.results.find(t=>t.target===key&&predictionHasValue(t))?.prediction)
    const subject=participantCode(receipt.personId)
    if(!subject)return null
    return {mode:'individual',record:reading.value.record,subject,sourceDate,origin:/^DEMO-\d{12}$/.test(subject)?'已编辑的单人合成示例':subject.startsWith('DEMO-')?'单人合成体验数据':'本次单人录入数据',version:r.model_version,
      estimates:'当次血压估计 '+estimate('sbp')+' / '+estimate('dbp')+' mmHg',
      analysis:r.results.length+' 项指标中有 '+receipt.estimatedCount+' 项提供估计，其余指标不作数值判断。',
      quality:'已按全血铅、镉与总汞输入完成当次估计。模型未确定职业来源、临床诊断或个体治疗目标。',skipped:0,warnings:null}
  })
  const draft=computed(()=>input.value?createClinicalDraft(input.value,form.value):null)
  const tracking=useState<{key:string;code:string;board:Board}|null>('clinical:tracking',()=>null)
  const handoffKey=computed(()=>JSON.stringify([ticket.value,form.value.bp,form.value.exposure,input.value?.record??null]))
  const matches=computed(()=>!!draft.value&&tracking.value?.key===handoffKey.value)
  const writable=computed(()=>!incomplete.value&&matches.value&&confirmed.value&&!draft.value?.urgent)
  const serial=useState('clinical:ref',()=>({key:'',code:''}))
  function getCode(){
    if(matches.value)return tracking.value!.code
    if(serial.value.key!==handoffKey.value){
      const bytes=crypto.getRandomValues(new Uint8Array(5))
      serial.value={key:handoffKey.value,code:'R-'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('').toUpperCase()}
    }
    return serial.value.code
  }
  function startTracking(replace=false){
    if(incomplete.value||!draft.value||draft.value.urgent||!confirmed.value||exporting.value)return false
    if(matches.value)return true
    if(tracking.value&&!replace)return false
    tracking.value={key:handoffKey.value,code:getCode(),board:draftBoard(draft.value,new Date())}
    return true
  }
  function recordAction(task:CareTask,cmd:CareUpdate){
    if(!tracking.value||!writable.value)throw Error('方案信息已变化，请核对当前建议书。')
    tracking.value.board=advanceDraft(tracking.value.board,task,cmd,new Date())
  }
  async function exportPlan(){
    if (incomplete.value||!draft.value||!confirmed.value||exporting.value) return
    const saved=draft.value
    const key=ticket.value
    const expected=viewVersion
    exporting.value=true;failure.value=''
    try {
      const {renderReview}=await import('~/utils/exportReview')
      const file=await renderReview(saved,getCode())
      if(expected!==viewVersion)return
      if(ticket.value!==key||draft.value!==saved||!confirmed.value){
        failure.value='信息已更新，原文件未下载。请重新核对。'
        return
      }
      const link=document.createElement('a')
      link.href=URL.createObjectURL(file)
      link.download=saved.title+'_待复核.docx'
      link.click()
      window.setTimeout(()=>URL.revokeObjectURL(link.href),30000)
    } catch {if(expected===viewVersion)failure.value='未能生成文件，请核对当前资料并重试。'}
    finally{exporting.value=false}
  }
  return {draft,form,visit,reading,screeningState,incomplete,loadScreening,ticket,tracking,matches,writable,startTracking,recordAction,exportPlan,exporting,confirmed,failure,resetForm}
}
