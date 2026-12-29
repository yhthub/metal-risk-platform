<template>
  <section v-if="planReady" class="analysis-context" aria-labelledby="analysis-context-title">
    <header class="context-heading">
      <div><span class="context-eyebrow"><el-icon aria-hidden="true"><CircleCheckFilled /></el-icon> 风险分析已完成</span><h2 id="analysis-context-title">本次{{ isBatch ? '群体' : '单人' }}干预工作台</h2><p>{{ sourceLabel }}</p></div>
      <NuxtLink :to="{ path: '/risk/report', query: { mode: analysisMode } }" class="context-report">查看本次分析报告 →</NuxtLink>
    </header>
    <dl class="context-metrics">
      <div><dt>{{ isBatch ? '已分析对象 / 导入对象' : '本次对象编号' }}</dt><dd>{{ isBatch ? `${cohortResult?.processed_records} / ${cohortResult?.total_records}` : analysisCompletion?.personId }}</dd></div>
      <div><dt>有估计值的指标</dt><dd>{{ estimatedTargets.length }} <small>项</small></dd></div>
      <div><dt>{{ isBatch ? '未纳入模型分析的对象' : '暂不提供估计的指标' }}</dt><dd>{{ isBatch ? cohortResult?.skipped_records : (lastResult?.results.length || 0) - estimatedTargets.length }} <small>{{ isBatch ? '人' : '项' }}</small></dd></div>
    </dl>
    <div class="context-targets"><span>本次分析范围</span><span v-for="target in estimatedTargets" :key="target.target" class="target-chip">{{ target.label_zh }}</span></div>
    <div class="context-next">
      <article><el-icon aria-hidden="true"><DocumentChecked /></el-icon><div><h3>复核分析结果</h3><p>{{ isBatch && cohortResult?.skipped_records ? `有 ${cohortResult.skipped_records} 个对象未纳入模型分析，可在分析报告核对原因。` : '结合原始检测报告复核估计结果，明确需要进一步确认的事项。' }}</p><NuxtLink :to="{ path: '/risk', query: { mode: analysisMode } }">返回分析详情 →</NuxtLink></div></article>
      <article><el-icon aria-hidden="true"><OfficeBuilding /></el-icon><div><h3>确认实际接触条件</h3><p>本次输入指标包含铅、镉和总汞。岗位、接触工龄及现场防护条件仍需核实。</p><span class="context-status">岗位资料待确认</span></div></article>
      <article><el-icon aria-hidden="true"><FirstAidKit /></el-icon><div><h3>查阅适用干预措施</h3><p>按岗位与暴露因素查阅防护、随访和交接安排，再由专业人员确认适用性。</p><button type="button" @click="emit('browse')">查看典型干预方案 →</button></div></article>
    </div>
    <p class="context-note">本次分析与下方职业案例分别展示。模型估计不替代诊断，也不直接决定治疗或岗位调整。</p>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { CircleCheckFilled, DocumentChecked, FirstAidKit, OfficeBuilding } from '@element-plus/icons-vue'
import { predictionHasValue } from '~/utils/riskPrediction'
const emit = defineEmits<{ browse: [] }>()
const { planReady, analysisMode, analysisCompletion, lastResult, cohortResult, batchIntake } = usePredictionState()
const isBatch = computed(() => analysisMode.value === 'batch')
const estimatedTargets = computed(() => isBatch.value
  ? (cohortResult.value?.summary || []).filter(row => row.estimated_count > 0)
  : (lastResult.value?.results || []).filter(predictionHasValue))
const sourceLabel = computed(() => {
  if (!isBatch.value) return '已接入当前对象的有效分析结果；后续安排以实际接触情况与专业评估为依据。'
  return batchIntake.value?.provenance?.id === 'nhanes_2017_2018_risk_demo_20'
    ? '数据来源：NHANES 2017–2018 公开样本，20 人体验数据；未包含职业岗位档案。'
    : '已接入本次导入文件的完整群体分析结果；以下摘要仅对应当前批次。'
})
</script>

<style scoped>
.analysis-context { margin: 0 0 32px; padding: clamp(20px,2.5vw,34px); border: 1px solid #d3e0dc; border-radius: 16px; background: white; color: #223748; }
.context-heading { display: flex; align-items: center; justify-content: space-between; gap: 20px; }
.context-eyebrow { display: inline-flex; align-items: center; gap: 6px; color: #226655; font-size: var(--type-caption); font-weight: var(--weight-semibold); }
.context-eyebrow .el-icon { color: #328574; font-size: 16px; }
.context-heading h2 { font-size: var(--type-section); font-weight: var(--weight-bold); letter-spacing:normal; margin: 6px 0; }
.context-heading p, .context-note { font-size: var(--type-caption); line-height: 1.7; color: #536b7b; margin: 0; }
.context-report { flex-shrink: 0; padding: 10px 14px; border: 1px solid #b5cec6; border-radius: 7px; background: white; color: #216a59; text-decoration: none; font-size: var(--type-control); font-weight: var(--weight-semibold); }
.context-metrics { display: grid; grid-template-columns: minmax(0,1.2fr) repeat(2,minmax(0,1fr)); gap: 18px; margin: 22px 0 14px; padding: 17px 19px; border-radius: 10px; background:#f0f6f4; }
.context-metrics div + div { padding-left: 20px; border-left: 1px solid #dae6e2; }
.context-metrics dt { color: #4a6274; font-size: var(--type-caption); }
.context-metrics dd { font-size: clamp(20px,2vw,29px); font-weight: var(--weight-semibold); color: #184c43; margin: 5px 0 0; line-height: 1.25; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
.context-metrics small { font-size: var(--type-caption); font-weight: var(--weight-medium); }
.context-targets { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; font-size: var(--type-caption); color: #557182; padding-bottom: 20px; }
.context-targets > span:first-child { margin-right: 4px; }
.target-chip { padding: 3px 8px; border: 1px solid #dbe5ea; border-radius: 5px; background: #fff; color: #345168; }
.context-next { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 20px; border-top: 1px solid #dce6e7; padding: 20px 0 16px; }
.context-next article { display: flex; align-items: flex-start; gap: 10px; }
.context-next article > .el-icon { display:grid; place-items:center; flex: none; width:30px; height:30px; border-radius:8px; background:#eef3f7; color:#3d647e; font-size:16px; }
.context-next h3 { font-size: var(--type-subheading); margin: 0 0 7px; }
.context-next p { color: #536979; font-size: var(--type-body); line-height: var(--leading-body); margin: 0 0 10px; }
.context-next a, .context-next button { border: 0; padding: 0; background: none; color: #266858; font: inherit; font-size: var(--type-control); font-weight: var(--weight-semibold); text-decoration: none; cursor: pointer; }
.context-status { display: inline-block; color: #846239; background: #f7f0e5; padding: 2px 7px; border-radius: 4px; font-size: var(--type-note); }
.context-note { border-top: 1px solid #e3eae9; padding-top: 12px; font-size: var(--type-note); }
a:hover, button:hover { text-decoration: underline; }
a:focus-visible, button:focus-visible { outline: 3px solid #83b9db; outline-offset: 3px; }
@media (max-width:760px) { .analysis-context { padding: 18px 15px; } .context-heading { align-items: flex-start; flex-direction: column; gap: 12px; } .context-metrics { gap: 6px; padding:12px 10px; } .context-metrics div + div { padding-left: 6px; } .context-metrics dd { font-size: 18px; } .context-next { grid-template-columns: 1fr; gap: 18px; } }
</style>
