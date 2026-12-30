<script setup lang="ts">
import { ArrowRight, Tickets, Download, Document, Link, Warning } from '@element-plus/icons-vue'
import { individualStatus, groupStatus, exposureStatus } from '~/utils/clinicalDraft'
import { hypertensionEvidence } from '~/utils/hypertensionEvidence'
const {draft,form,visit,reading,screeningState,incomplete,loadScreening,ticket,confirmed,failure,exportPlan,exporting,resetForm,tracking,matches,startTracking}=useClinicalDraft()
const replacePanel=ref<HTMLDialogElement>()
function track(replace=false){
  if(tracking.value&&!matches.value&&!replace){replacePanel.value?.showModal();return}
  replacePanel.value?.close()
  if(startTracking(replace))navigateTo('/workbench?source=analysis')
}
watch(ticket,()=>loadScreening(),{immediate:true})
const batch=computed(()=>draft.value?.mode==='batch')
const statuses=computed(()=>batch.value?groupStatus:individualStatus)
</script>

<template>
  <section v-if="draft" class="decision" aria-labelledby="current-plan">
    <div class="top">
      <PulseRibbon class="draft-symbol" />
      <div class="source-title"><span>本次{{batch?'群体':'个人'}}分析</span><h2 id="current-plan">{{draft.subject}} <small>{{draft.origin}}</small></h2></div>
      <NuxtLink :to="'/risk/report?mode='+draft.mode" class="ui-btn"><el-icon><Document/></el-icon>分析报告</NuxtLink>
    </div>
    <div class="summary">
      <div><strong>{{draft.estimates}}</strong><p>{{draft.analysis}}</p></div>
      <p>{{draft.quality}}</p>
    </div>
    <div class="decision-body">
      <div class="check">
        <h3>补充核对</h3>
        <p>根据已有记录选择。资料不全时保留未核实状态，系统会列出待补项目。</p>
        <label>血压管理记录
          <select v-model="form.bp" :disabled="exporting">
            <option v-for="(item,key) in statuses" :key="key" :value="key">{{item}}</option>
          </select>
        </label>
        <label>岗位与防护条件
          <select v-model="form.exposure" :disabled="exporting">
            <option v-for="(item,key) in exposureStatus" :key="key" :value="key">{{item}}</option>
          </select>
        </label>
        <CareReading v-if="!batch" v-model="visit" :check="reading" :disabled="exporting"/>
        <div v-else class="survey">
          <h3>原表血压核查</h3>
          <template v-if="draft.record">
            <p><strong>{{draft.record.summary}}</strong></p>
            <p>{{draft.record.detail}}</p>
            <p>均值要求两项各有至少两次有效读数。单次明显升高另按成人去重，两处人数可重叠。筛查与模型纳入条件不同。</p>
          </template>
          <p v-else-if="screeningState==='loading'" role="status">核对原表读数中…</p>
          <p v-else-if="screeningState==='failed'" role="alert">本次未取得原表汇总，建议中将保留人工核查。<button type="button" class="plain" :disabled="exporting" @click="loadScreening(true)">重试</button></p>
          <p v-else>原表缺少完整的血压字段。请核对原始测量记录。</p>
        </div>
        <button type="button" class="plain" :disabled="exporting" @click="resetForm">清除补充信息</button>
        <p class="boundary">模型估计不替代临床测量。处置及岗位适宜性由专业人员评估。{{batch?'单位仅接收汇总反馈。':'如出现意识障碍、突发言语障碍或持续剧烈胸背痛等急症警示，立即呼叫 120。'}}</p>
      </div>
      <div class="actions" aria-live="polite">
        <div class="cap"><h3>{{draft.urgent?'立即处理':'推荐措施与复核要求'}}</h3><span>{{draft.actions.length}} 项 · 待专业复核</span></div>
        <p v-if="batch&&draft.record?.severeCount" class="urgent" role="alert">请优先核查 {{draft.record.severeCount}} 名成人的单次明显升高读数及当时处置。平均值不能排除此类情况。</p>
        <p v-if="!batch&&reading.severe" class="urgent" role="alert">有明显升高的原始读数。如为当前测量，须由医务人员立即评估。伴有意识障碍、突发言语障碍或剧烈胸背痛时请立即呼叫 120，不要等待录入完成。</p>
        <p v-else-if="draft.urgent||form.exposure==='failure'" class="urgent" role="alert"><el-icon><Warning/></el-icon>{{draft.urgent?'有急症警示时立即联系急救人员，不要等待报告。':'已登记作业异常，优先执行现场应急处置程序。'}}</p>
        <div v-if="!batch&&draft.record" class="visit-note">
          <strong>{{draft.record.summary}}</strong><p>{{draft.record.detail}}</p>
          <p>模型输出与实测记录分别保留。复核时以原始报告、测量条件和医师意见为准。</p>
        </div>
        <details v-for="(action,i) in draft.actions" :key="action.title" :open="i===0 || (i===1&&!batch&&!!draft.record)">
          <summary><i aria-hidden="true" class="action-index">{{ i+1 }}</i><b>{{action.title}}</b><span>{{action.when}}</span></summary>
          <p>{{action.reason}}</p>
          <dl>
            <div><dt>责任岗位</dt><dd>{{action.owner}}</dd></div>
            <div><dt>执行安排</dt><dd>{{action.steps}}</dd></div>
            <div><dt>完成依据</dt><dd>{{action.check}}</dd></div>
          </dl>
          <div class="references"><a v-for="ref in action.refs" :key="ref" :href="hypertensionEvidence[ref].url" target="_blank" rel="noopener noreferrer">
            <el-icon><Link/></el-icon>{{hypertensionEvidence[ref].title}}</a></div>
        </details>
      </div>
    </div>
    <div class="output">
      <div>
        <label><input type="checkbox" v-model="confirmed" :disabled="exporting||incomplete"/>已核对本次分析对象、资料来源和待补事项</label>
        <p>本次建议和任务保留在当前标签页，刷新前请导出。修改资料后需重新核对。</p>
        <p v-if="incomplete&&!batch" role="alert">原始读数尚未核对完整，暂不导出或转交。</p>
        <p v-if="failure" role="alert">{{failure}}</p>
      </div>
      <div class="buttons">
        <NuxtLink to="/reports">报告中心 <el-icon><ArrowRight/></el-icon></NuxtLink>
        <button v-if="!draft.urgent" type="button" class="ui-btn" :disabled="!confirmed||exporting" @click="track()">
          <el-icon><Tickets/></el-icon>{{matches?'继续处理任务':'转入随访工作台'}}
        </button>
        <button type="button" class="ui-btn primary" :disabled="!confirmed||exporting" @click="exportPlan">
          <el-icon><Download/></el-icon>{{exporting?'生成中…':'导出待复核稿 Word'}}
        </button>
      </div>
    </div>
    <dialog ref="replacePanel" aria-labelledby="replace-current-title">
      <h3 id="replace-current-title">替换上一次的交接清单？</h3>
      <p>当前标签页仅保留一份分析任务。替换将清除 {{tracking?.code}} 的登记与复核记录，专项档案演练不受影响。</p>
      <div class="buttons">
        <NuxtLink to="/workbench?source=analysis" @click="replacePanel?.close()">先查看原清单</NuxtLink>
        <button type="button" class="ui-btn" autofocus @click="replacePanel?.close()">取消</button>
        <button type="button" class="ui-btn primary" @click="track(true)">确认替换</button>
      </div>
    </dialog>
  </section>
</template>
<style scoped>
dialog{width:min(460px,92vw);padding:24px;margin:auto;color:var(--ink);border:0;border-radius:14px}
dialog::backdrop{background:#12304466}
dialog p{margin:14px 0 20px!important}
dialog .buttons{justify-content:flex-end}
.decision{color:var(--ink);line-height:1.7;font-size:14px;border:1px solid var(--line);border-radius:14px;overflow:hidden;background:white;margin:18px 0 26px}
.top,.summary,.decision-body,.output{padding:22px clamp(18px,2.1vw,32px)}
.top,.cap,.output,.buttons,.references,.buttons a,.references a,.output label,.urgent {display:flex;gap:12px;align-items:center;flex-wrap:wrap}
.top,.cap,.output{justify-content:space-between}
.top{padding-bottom:11px}
.top span,.cap span{font-size:13px;color:var(--sea);font-weight:620}
h2{font-size:22px;line-height:1.6;font-weight:670;margin:3px 0 0;overflow-wrap:anywhere}
h2 small{font-size:14px;margin-left:10px;font-weight:480;color:var(--muted)}
h3{font-size:17px;font-weight:670;margin:0}
p,dd,dl{margin:0}
.summary,.decision-body{display:grid;grid-template-columns:minmax(290px,.9fr) minmax(0,1.7fr);gap:30px;border-bottom:1px solid var(--line)}
.summary{padding-top:6px;align-items:center}
.summary>p,.check p,.output p{font-size:13px;color:var(--muted);line-height:1.8}
.summary strong{font-size:16px;color:#234d76}
.summary p,.check>p{margin-top:5px}
.summary>p{background:#f4f8fb;padding:10px 16px;border-radius:7px}
.check{padding-right:26px;border-right:1px solid var(--line)}
.visit-note{padding:13px 17px;border-radius:8px;background:#edf7f5;margin:10px 0 14px;border-left:3px solid var(--sea)}
.visit-note strong{color:var(--sea)}
.visit-note p{font-size:13px;line-height:1.75;color:#415d65;margin-top:3px}
.survey{padding:13px 15px;background:#f3f8f8;margin-top:16px;border-radius:9px}.survey h3{font-size:15px;color:#205552}.survey strong{color:#203a55}
.check label{display:block;margin-top:18px;font-weight:620}
.check select{width:100%;color:var(--ink);background:white;border:1px solid #ccdae1;border-radius:8px;padding:10px;font-size:14px;font-weight:450;line-height:1.6;min-height:42px;margin-top:7px}
.plain{font-size:13px;color:var(--ocean);background:none;border:0;padding:8px 0}
.check .boundary{border-top:1px solid var(--line);margin-top:10px;padding-top:16px}
.cap{margin-bottom:10px}
.urgent{font-weight:600;color:#8e4214;background:#fff2e8;border-radius:7px;padding:11px}
details{border-top:1px solid var(--line)}
summary{display:flex;align-items:center;gap:10px;cursor:pointer;font-size:15px;padding:15px 0;list-style:none}
summary::-webkit-details-marker{display:none}
summary::after{content:"＋";color:var(--sea)}
details[open] summary::after{content:"−"}
summary span{margin-left:auto;font-size:13px;color:var(--sea);flex-shrink:0}
details p{color:#4c6171;line-height:1.8}
dl{margin:12px 0}
dl>div{display:grid;grid-template-columns:66px 1fr;gap:10px;margin:9px 0;align-items:baseline}
dt{color:var(--muted);font-size:13px}
.references{margin:12px 0 18px;gap:6px 15px}
.buttons a,.references a{color:var(--ocean);gap:5px;text-decoration:none;font-size:13px}
.references a:hover,.buttons a:hover{text-decoration:underline}
.output{background:#f6fafb;padding-block:18px}
.output label{font-weight:610;gap:8px;cursor:pointer;flex-wrap:nowrap}
.output input{width:16px;height:16px;accent-color:var(--sea);flex-shrink:0}
.output p{margin-top:3px}
.output p[role=alert]{color:#98460c}
@media(max-width:920px){.summary,.decision-body{grid-template-columns:1fr;gap:14px}.check{padding:0 0 16px;border-right:none;border-bottom:1px solid var(--line)}.check select{font-size:16px}.decision-body{gap:22px}}
@media(max-width:540px){.top,.summary,.decision-body,.output{padding:16px 14px}.summary{padding-top:0}.buttons{flex-direction:row-reverse;justify-content:flex-end}h2 small{margin:0;display:block}summary{flex-wrap:wrap;gap:5px}summary span{font-size:12px}dl>div{display:block}dt{font-weight:620;margin-bottom:3px}.output label{align-items:flex-start}.output input{margin-top:4px}}
</style>

<style scoped src="../assets/css/plan-draft.css"></style>
