<template>
  <div class="system-layout">
    <Sidebar default-active="3-1" />
    <main class="main-content">
      <header class="ep-header">
        <div class="nav-wrapper">
          <div class="back-link" @click="goBack">
            <el-icon class="back-icon"><ArrowLeft /></el-icon>
            <span class="back-text">返回预测控制台</span>
            <span class="divider">|</span>
            <span class="page-title-top">健康指标估计深度报告</span>
          </div>
          <div class="ep-right-zone">
            <div class="user-profile"><div class="avatar">Dr.</div><span>职业卫生研究视图</span></div>
          </div>
        </div>
      </header>

      <div class="report-view-wrapper">
        <div class="report-paper">
          <div class="report-watermark">RESEARCH ESTIMATION REPORT</div>
          <div class="report-header">
            <div class="rh-left">
              <svg class="report-logo-custom" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
              </svg>
              <div class="rh-text">
                <h1>健康指标条件估计与模型响应报告</h1>
                <p>数据来源：{{ sourceLabel }} | 报告查看时间：{{ viewedAt || '—' }}</p>
                <p v-if="result" class="model-version">版本：{{ result.model_version }} · 当前对象：{{ result.person_id || '未提供编号' }}</p>
              </div>
            </div>
            <div class="rh-right"><div class="risk-seal"><span>研究用途</span><strong>测试版本</strong></div></div>
          </div>

          <el-divider />
          <p class="report-desc scope-note">{{ PREDICTION_SCOPE_NOTE }}</p>
          <div v-if="!hasReport" class="empty-report">
            <h2>暂无本次预测报告</h2>
            <p>请先在预测控制台完成真实模型计算。本页不读取静态人员名单或模拟图；刷新或关闭会话后需要重新计算。</p>
            <el-button type="primary" plain @click="goBack">返回预测控制台</el-button>
          </div>

          <div class="report-section">
            <h3 class="rs-title">一、 {{ visibleBatch ? '本页人员与当次指标估计' : '当前对象与当次指标估计' }}</h3>
            <p class="report-desc">保留输入记录与原始单位，展示{{ selectedLabel }}的模型估计；不筛选“高危人员”，不推断临床危险等级。{{ visibleBatch ? '此表仅含当前已处理页面，不代表全文件统计。' : '一次单人输入不能推导人群患病率。' }}</p>
            <div v-if="hasReport" class="worker-table">
              <div class="wt-header">
                <span>对象编号</span><span>年龄 / BMI</span><span>全血铅</span><span>全血镉 / 总汞</span><span>{{ selectedLabel }}</span>
              </div>
              <div class="wt-row" v-for="row in reportRows" :key="row.key">
                <span class="w-name"><strong>{{ row.id }}</strong><small>{{ row.recordStatus }}</small></span>
                <span>{{ row.age }} 岁<br />{{ row.bmi }} kg/m²</span>
                <span>{{ row.pb }}</span>
                <span>{{ row.cd }}<br />{{ row.hg }}</span>
                <span class="w-score">{{ row.estimate }}<small>{{ row.reason }}</small></span>
              </div>
            </div>
            <div v-else class="report-empty">尚无本次输入及估计记录</div>
          </div>

          <div class="report-section highlight">
            <h3 class="rs-title">二、 当前对象 12 项健康指标估计</h3>
            <el-row :gutter="40">
              <el-col :span="10">
                <div v-if="hasReport" class="chart-box-report" ref="reportGaugeRef"></div>
                <div v-else class="chart-box-report report-empty">待完成真实模型计算</div>
                <p class="chart-caption">可提供数值的结局占比；不是患病概率</p>
              </el-col>
              <el-col :span="14">
                <div v-if="result && hasReport" class="disease-list">
                  <div class="d-item" v-for="outcome in result.results" :key="outcome.target">
                    <div class="d-info">
                      <span class="d-name">{{ outcome.label_zh }}</span>
                      <span class="d-val" :class="predictionHasValue(outcome) ? 'estimate' : 'withheld'">{{ predictionHasValue(outcome) ? formatPredictionNumber(outcome.prediction) + ' ' + outcome.unit : '暂不出值' }}</span>
                    </div>
                    <el-progress :percentage="predictionHasValue(outcome) ? 100 : 0" color="#3B82F6" :stroke-width="3" :show-text="false" class="custom-progress" />
                    <small class="outcome-note">{{ predictionHasValue(outcome) ? predictionIntervalLabel(outcome) : predictionReason(outcome) }}</small>
                  </div>
                </div>
                <div v-else class="report-empty">不以固定百分比填充结局</div>
              </el-col>
            </el-row>
            <p class="report-desc"><strong>[结果说明]：</strong>{{ availableCount }} 项可提供探索性数值。其余项目保留暂不出值的原因；暂不出值既不表示正常，也不表示已经患病。{{ INTERVAL_NOTE }}</p>
          </div>

          <div class="report-section">
            <h3 class="rs-title">三、 全血暴露输入与当前模型特征贡献</h3>
            <el-row :gutter="40">
              <el-col :span="12">
                <div v-if="hasReport" class="chart-box-report" ref="reportRadarRef"></div>
                <div v-else class="chart-box-report report-empty">待录入全血铅、镉、总汞及原始单位</div>
                <p class="chart-caption">三个独立数值轴，各保留录入单位；条长不可跨金属比较</p>
              </el-col>
              <el-col :span="12">
                <div v-if="hasReport && shapOption" class="chart-box-report shap-chart" ref="reportShapRef"></div>
                <div v-else class="chart-box-report report-empty">{{ chartReason(charts?.explanation, '当前对象尚无真实 SHAP 贡献结果') }}</div>
              </el-col>
            </el-row>
            <p class="report-desc"><strong>[模型解释]：</strong>{{ explanationText }} 带符号的 SHAP 值只解释本次模型输出，包含缺失输入分支；不表示金属的因果效应或人体毒性强弱。</p>
          </div>

          <div class="report-section highlight">
            <h3 class="rs-title">四、 全血铅输入敏感性与模型响应</h3>
            <el-row :gutter="40"><el-col :span="24">
              <div v-if="hasReport && doseOption" class="chart-box-report" ref="reportDoseResponseRef" style="height: 300px;"></div>
              <div v-else class="chart-box-report report-empty" style="height: 300px;">{{ chartReason(charts?.dose_response, '当前对象尚无铅输入敏感性计算') }}</div>
            </el-col></el-row>
            <p class="report-desc"><strong>[响应说明]：</strong>{{ charts?.dose_response.note || '固定当前对象其余模型输入，仅改变全血铅，查看当前所选指标的真实模型输出。' }} 横轴为全血铅浓度，纵轴为{{ selectedLabel }}估计值；不能据此认定致病阈值、未来发病率或干预效果。</p>
          </div>

          <div class="report-section">
            <h3 class="rs-title">五、 全血铅 × 镉联合输入响应</h3>
            <el-row :gutter="40"><el-col :span="24">
              <div v-if="hasReport && jointOption" class="chart-box-report" ref="reportJointEffectRef" style="height: 300px;"></div>
              <div v-else class="chart-box-report report-empty" style="height: 300px;">{{ chartReason(charts?.joint_response, '当前对象尚无联合输入响应计算') }}</div>
            </el-col></el-row>
            <p class="report-desc"><strong>[联合响应说明]：</strong>{{ charts?.joint_response.note || '固定当前对象其余输入，枚举全血铅与镉的组合，以所选指标原单位显示模型估计。' }} 颜色深浅只表示模型输出大小，不能证明协同致毒、独立风险叠加或因果交互作用。</p>
          </div>

          <div class="report-section" v-if="result?.warnings?.length">
            <p class="report-desc"><strong>[输入与适用性提示]：</strong><br /><span v-for="warning in result.warnings" :key="warning">{{ warning }}<br /></span></p>
          </div>
          <div class="report-footer">
            <div class="sign-area">
              <p>系统算法流：<span class="sign-system">{{ algorithmLabel }}</span></p>
              <p class="chart-caption">横断面同期指标估计 · 非诊断 · 未完成职业人群外部验证</p>
            </div>
            <div class="report-btns">
              <el-button :disabled="!hasReport" @click="exportJson">下载 JSON</el-button>
              <el-button :disabled="!hasReport" @click="exportCsv">下载 CSV</el-button>
              <el-button type="success" size="large" :disabled="!hasReport" @click="handlePrint"><el-icon><Printer /></el-icon> 打印并存档报告</el-button>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, nextTick, onBeforeUnmount, watch } from 'vue'
import { ArrowLeft, Printer } from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import { buildGaugeOption, buildShapOption, buildDoseOption, buildJointOption, chartReason, selectedOutcome } from '~/utils/riskDashboard'
import { INTERVAL_NOTE, METAL_FIELDS, PREDICTION_SCOPE_NOTE, batchPredictionCsv, downloadPrediction, formatPredictionNumber, predictionCsv, predictionHasValue, predictionIntervalLabel, predictionJson, predictionReason } from '~/utils/riskPrediction'
import type { PredictionRequest, PredictionOutcome } from '~/utils/riskPrediction'

const { lastResult, lastRequest, dashboard, batchResult, selectedRow, selectedTarget } = usePredictionState()
const result = computed(() => dashboard.value?.prediction || lastResult.value)
const request = computed(() => dashboard.value?.input || lastRequest.value)
const charts = computed(() => dashboard.value?.charts)
const hasReport = computed(() => !!(result.value && request.value))
const viewedAt = ref('')
const currentTarget = computed(() => charts.value?.target || selectedTarget.value)
const selectedLabel = computed(() => charts.value?.label_zh || (result.value ? selectedOutcome(result.value, currentTarget.value)?.label_zh : null) || '所选指标')
const visibleBatch = computed(() => selectedRow.value !== null && batchResult.value?.records.some(row => row.row_number === selectedRow.value) ? batchResult.value : null)
const sourceLabel = computed(() => visibleBatch.value ? '群体导入 · ' + visibleBatch.value.file_id : hasReport.value ? '本次单人录入' : '暂无本次输入')
const availableCount = computed(() => result.value?.results.filter(predictionHasValue).length || 0)
const shapOption = computed(() => charts.value ? buildShapOption(charts.value) : null)
const doseOption = computed(() => charts.value ? buildDoseOption(charts.value) : null)
const jointOption = computed(() => charts.value ? buildJointOption(charts.value) : null)
const explanationText = computed(() => charts.value?.explanation.status === 'AVAILABLE'
  ? '当前所选指标：' + selectedLabel.value + '；贡献尺度：' + (charts.value.explanation.scale_label || '未提供') + '。' + (charts.value.explanation.note || '')
  : chartReason(charts.value?.explanation, '本次尚无可用的模型解释结果。'))
const algorithmLabel = computed(() => result.value ? Array.from(new Set(result.value.results.flatMap(row => row.model_family))).join(' + ') + ' · ' + result.value.model_version : '等待真实模型响应')

function metalLabel(input: PredictionRequest | undefined | null, key: 'pb' | 'cd' | 'hg'): string {
  const value = input?.person[key]
  const unit = input?.measurements[key]?.unit
  return typeof value === 'number' && Number.isFinite(value) ? formatPredictionNumber(value, 3) + ' ' + (unit || '单位未提供').replace('ug', 'μg') : '未提供'
}
function tableRow(id: string, input: PredictionRequest | null | undefined, outcome: PredictionOutcome | undefined, key: string, recordStatus: string, reason?: string) {
  return { key, id: id || '未提供编号', age: formatPredictionNumber(input?.person.age, 0), bmi: formatPredictionNumber(input?.person.bmi),
    pb: metalLabel(input, 'pb'), cd: metalLabel(input, 'cd'), hg: metalLabel(input, 'hg'), recordStatus,
    estimate: outcome && predictionHasValue(outcome) ? formatPredictionNumber(outcome.prediction) + ' ' + outcome.unit : '暂不出值',
    reason: outcome ? (predictionHasValue(outcome) ? '' : predictionReason(outcome)) : reason || '缺少可用估计结果' }
}
const reportRows = computed(() => {
  if (!result.value || !request.value) return []
  if (visibleBatch.value) return visibleBatch.value.records.map(row => tableRow(row.person_id, row.input, row.results?.find(item => item.target === currentTarget.value), String(row.row_number), '原始行 ' + row.row_number, row.reason))
  return [tableRow(result.value.person_id, request.value, selectedOutcome(result.value, currentTarget.value), 'current', '本次对象')]
})
const goBack = async () => { await navigateTo('/risk') }
const handlePrint = () => { if (typeof window !== 'undefined' && hasReport.value) setTimeout(() => window.print(), 500) }
const exportJson = () => {
  if (!result.value || !request.value) return
  const content = { ...JSON.parse(predictionJson(request.value, result.value)), dashboard: dashboard.value, batch_current_page: visibleBatch.value }
  downloadPrediction(JSON.stringify(content, null, 2), 'json')
}
const exportCsv = () => { if (result.value) downloadPrediction(visibleBatch.value ? batchPredictionCsv(visibleBatch.value) : predictionCsv(result.value), 'csv') }

// Separate independent axes: Pb/Cd/Hg retain their original units, not a mixed-unit radar.
function buildBloodInputOption(input: PredictionRequest): echarts.EChartsOption {
  return {
    grid: METAL_FIELDS.map((_, index) => ({ left: 86, right: 60, top: 20 + index * 78, height: 31 })),
    xAxis: METAL_FIELDS.map((metal, index) => ({ type: 'value' as const, gridIndex: index, min: 0, splitNumber: 2,
      name: input.measurements[metal.key].unit.replace('ug', 'μg'), nameTextStyle: { fontSize: 10 }, axisLabel: { fontSize: 9 }, splitLine: { lineStyle: { type: 'dashed' as const } } })),
    yAxis: METAL_FIELDS.map((metal, index) => ({ type: 'category' as const, gridIndex: index, data: [metal.label], axisTick: { show: false }, axisLine: { show: false }, axisLabel: { fontSize: 10 } })),
    series: METAL_FIELDS.map((metal, index) => ({ type: 'bar' as const, xAxisIndex: index, yAxisIndex: index,
      data: [input.person[metal.key]], barMaxWidth: 18, itemStyle: { color: '#3B82F6', borderRadius: [0, 3, 3, 0] }, label: { show: true, position: 'right' as const, formatter: () => formatPredictionNumber(input.person[metal.key], 3), fontSize: 10 } }))
  }
}
const reportGaugeRef = ref<HTMLElement | null>(null)
const reportRadarRef = ref<HTMLElement | null>(null)
const reportShapRef = ref<HTMLElement | null>(null)
const reportDoseResponseRef = ref<HTMLElement | null>(null)
const reportJointEffectRef = ref<HTMLElement | null>(null)
let chartsInstances: echarts.ECharts[] = []
let mounted = false
const clearCharts = () => { chartsInstances.forEach(chart => chart.dispose()); chartsInstances = [] }
function initReportCharts() {
  clearCharts()
  if (!hasReport.value || !result.value || !request.value || !mounted) return
  const candidates: Array<[HTMLElement | null, unknown]> = [
    [reportGaugeRef.value, buildGaugeOption(result.value)],
    [reportRadarRef.value, buildBloodInputOption(request.value)],
    [reportShapRef.value, shapOption.value],
    [reportDoseResponseRef.value, doseOption.value],
    [reportJointEffectRef.value, jointOption.value]
  ]
  for (const [element, option] of candidates) if (element && option) {
    const chart = echarts.init(element); chart.setOption(option as echarts.EChartsOption); chartsInstances.push(chart)
  }
}
const resizeCharts = () => { chartsInstances.forEach(chart => chart.resize()) }
watch([dashboard, lastResult, lastRequest, selectedRow, selectedTarget], async () => {
  if (!mounted) return
  viewedAt.value = new Date().toLocaleString('zh-CN', { hour12: false })
  await nextTick(); initReportCharts()
}, { deep: true })
onMounted(async () => {
  mounted = true
  viewedAt.value = new Date().toLocaleString('zh-CN', { hour12: false })
  await nextTick(); initReportCharts()
  window.addEventListener('resize', resizeCharts)
})
onBeforeUnmount(() => { mounted = false; window.removeEventListener('resize', resizeCharts); clearCharts() })
</script>

<style lang="scss" scoped>
@use "sass:color";

:deep(.el-icon svg) { max-width: 1em; max-height: 1em; width: 1em; height: 1em; }

$color-primary: #1D4ED8; $color-primary-light: #EFF6FF; $color-bg: #E2E8F0; $text-main: #0F172A; $text-muted: #64748B; $border-color: #E2E8F0;
$color-safe: #10B981; $color-warn: #F59E0B; $color-danger: #EF4444; 

* { box-sizing: border-box; }
.system-layout { display: flex; height: 100vh; background-color: $color-bg; font-family: 'Inter', sans-serif; overflow: hidden; }

/* 侧边栏与顶栏 */
.sidebar { width: 280px; background-color: #fff; border-right: 1px solid $border-color; display: flex; flex-direction: column; z-index: 10; flex-shrink: 0; box-shadow: 2px 0 15px rgba(0,0,0,0.03); }
.brand-logo { height: 70px; display: flex; align-items: center; gap: 14px; padding: 0 24px; border-bottom: 1px solid $border-color; svg { width: 30px; height: 30px; color: $color-primary; flex-shrink: 0; } .brand-text { display: flex; flex-direction: column; } .title-en { font-size: 1.1rem; font-weight: 900; color: #1E3A8A; letter-spacing: -0.5px;} .title-cn { font-size: 0.8rem; font-weight: 600; color: #64748B; letter-spacing: 1px; margin-top: 2px;} }
.menu-container { overflow-y: auto; flex: 1; padding: 16px 0; :deep(.custom-el-menu) { border-right: none; .menu-group-title { font-size: 0.85rem; font-weight: 800; color: #94A3B8; padding: 24px 24px 10px 24px; letter-spacing: 1px;} .el-sub-menu__title, .el-menu-item { font-weight: 600; color: #475569; font-size: 1.05rem; margin: 6px 12px; border-radius: 8px; height: 50px; line-height: 50px;} .el-sub-menu__title:hover, .el-menu-item:hover { background-color: #F8FAFC; color: $color-primary; } .el-menu-item.is-active { background-color: $color-primary-light; color: $color-primary; font-weight: 700;} .el-icon { font-size: 1.3rem; margin-right: 12px; color: #64748B; } .is-active > .el-icon { color: $color-primary; } .el-sub-menu .el-menu-item { min-width: auto; padding-left: 55px !important; font-size: 0.95rem; font-weight: 500;} } }

.main-content { flex: 1; display: flex; flex-direction: column; height: 100vh; overflow-y: auto; scroll-behavior: smooth; }
.ep-header { height: 64px; background: #fff; border-bottom: 1px solid $border-color; position: sticky; top: 0; z-index: 50; display: flex !important; justify-content: center; flex-shrink: 0; }
.nav-wrapper { width: 100%; padding: 0 32px; display: flex !important; flex-direction: row !important; flex-wrap: nowrap !important; justify-content: space-between !important; align-items: center !important; height: 100%; max-width: none; }
.back-link { display: flex; flex-direction: row; align-items: center; gap: 12px; cursor: pointer; color: $text-main; transition: color 0.2s; &:hover { color: $color-primary; } .back-icon { font-size: 1.2rem; font-weight: bold;} .back-text { font-size: 1.05rem; font-weight: 700; letter-spacing: 1px;} .divider { color: #D1D5DB; font-weight: 300; margin: 0 8px; } .page-title-top { font-size: 1.1rem; font-weight: 800; color: $text-main; } }
.ep-right-zone { display: flex; align-items: center; flex-direction: row; }
.user-profile { display: flex; flex-direction: row; align-items: center; gap: 12px; font-weight: 600; color: $text-main; font-size: 0.95rem; white-space: nowrap; .avatar { width: 32px; height: 32px; border-radius: 50%; background: $color-primary-light; color: $color-primary; display: flex; justify-content: center; align-items: center; font-weight: 700; font-size: 0.9rem;} }

/* ==========================================
   报告页面主体
   ========================================== */
.report-view-wrapper { flex: 1 0 auto; padding: 40px 0; display: flex; justify-content: center; align-items: flex-start; animation: fadeIn 0.4s; }
.report-paper { background: #fff; width: 1000px; height: max-content; padding: 80px; position: relative; box-shadow: 0 20px 50px rgba(0,0,0,0.1); border-radius: 2px; }

.report-watermark { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-35deg); font-size: 70px; color: rgba(0,0,0,0.03); font-weight: 900; pointer-events: none; white-space: nowrap; }
.report-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; .rh-left { display: flex; align-items: center; gap: 12px; } .report-logo-custom { width: 34px; height: 34px; color: $color-primary; margin-bottom: 4px;} h1 { font-size: 26px; color: $text-main; margin: 0 0 10px 0; font-weight: 800; letter-spacing: -1px;} p { font-size: 13px; color: $text-muted; margin: 0; } .risk-seal { border: 3px solid $color-danger; width: 100px; height: 100px; border-radius: 50%; display: flex; flex-direction: column; justify-content: center; align-items: center; transform: rotate(15deg); span { font-size: 12px; color: $color-danger; } strong { font-size: 18px; color: $color-danger; } } }
.report-section { margin-top: 40px; .rs-title { font-size: 18px; font-weight: 800; color: $text-main; border-bottom: 2px solid $text-main; padding-bottom: 8px; margin-bottom: 20px; } &.highlight { background: #F8FAFC; padding: 30px; border-radius: 8px; border: 1px dashed $border-color;} .report-desc { font-size: 14px; color: #475569; line-height: 1.6; margin-top: 20px; background: #fff; padding: 12px; border-left: 4px solid $color-primary; border-radius: 4px;} }

/* 花名册表格 */
.worker-table {
  border: 1px solid $border-color; border-radius: 6px; overflow: hidden;
  .wt-header { display: grid; grid-template-columns: 2fr 1.5fr 1fr 1.5fr 1fr; background: #F1F5F9; padding: 12px 16px; font-weight: 700; color: $text-main; font-size: 0.9rem; }
  .wt-row { 
    display: grid; grid-template-columns: 2fr 1.5fr 1fr 1.5fr 1fr; padding: 12px 16px; border-bottom: 1px solid $border-color; font-size: 0.9rem; color: #334155; align-items: center;
    &:last-child { border-bottom: none; }
    &.danger { background: #FEF2F2; .w-score { color: $color-danger; font-weight: 800;} .w-factors { color: $color-danger; font-weight: 600;}}
    &.warn { background: #FFFBEB; .w-score { color: $color-warn; font-weight: 800;} .w-factors { color: $color-warn; font-weight: 600;}}
    .w-name strong { color: $text-main; font-size: 0.95rem; }
  }
}

.chart-box-report { width: 100%; height: 260px; }
.disease-list { display: flex; flex-direction: column; gap: 12px; }
.d-item { display: flex; flex-direction: column; gap: 6px; }
.d-info { display: flex; justify-content: space-between; font-size: 0.9rem; font-weight: 600; color: $text-main; .danger{color:$color-danger;} .warn{color:$color-warn;} .safe{color:$color-safe;} }
:deep(.custom-progress .el-progress-bar__outer) { background-color: #F1F5F9 !important; }

/* SHAP 归因图 */
.shap-chart { display: flex; flex-direction: column; gap: 12px; padding: 10px 0; }
.shap-row { display: flex; align-items: center; height: 22px; }
.s-label { width: 85px; text-align: right; padding-right: 12px; font-size: 0.8rem; font-weight: 700; color: $text-main; flex-shrink: 0; white-space: nowrap; z-index: 2;}
.s-track { flex: 1; position: relative; height: 100%; display: flex; align-items: center; }
.zero-line { position: absolute; left: 25%; top: -10px; bottom: -10px; width: 1px; border-left: 2px dashed #9CA3AF; z-index: 0; }
.s-bar { position: absolute; height: 18px; border-radius: 3px; z-index: 1; display: flex; align-items: center;}
.s-bar.pos { left: 25%; background: #EF4444; transform-origin: left; }
.s-bar.neg { right: 75%; background: #10B981; transform-origin: right; }
.s-val { position: absolute; font-size: 0.75rem; font-weight: 700; white-space: nowrap; }
.s-bar.pos .s-val { left: 100%; padding-left: 8px; color: #EF4444; }
.s-bar.neg .s-val { right: 100%; padding-right: 8px; color: #10B981; }

/* 桑基图与DAG图 */
.causal-graph { position: relative; height: 260px; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; overflow: hidden; }
.graph-svg { width: 100%; height: 100%; position: absolute; top: 0; left: 0; z-index: 1; display: block !important; max-height: none !important; max-width: none !important;}
.path-active { stroke: #EF4444; stroke-width: 3; stroke-dasharray: 10; animation: dashMove 1s linear infinite; filter: url(#glowRed); }
.delay-1 { animation-delay: 0.5s; } 
@keyframes dashMove { to { stroke-dashoffset: -20; } }
.c-node { position: absolute; transform: translate(-50%, -50%); padding: 10px 16px; border-radius: 8px; font-size: 0.9rem; font-weight: 700; background: #fff; box-shadow: 0 4px 6px rgba(0,0,0,0.05); z-index: 2; border-left: 4px solid; &.source { border-color: #3B82F6; } &.mechanism { border-color: #8B5CF6; } &.target { border-color: #10B981; } &.danger { background: #FEF2F2; border-color: #EF4444; color: #B91C1C; } &.warn { background: #FFFBEB; border-color: #F59E0B; color: #B45309; } }
.pulse-glow { animation: pulseRedShadow 2s infinite; }
@keyframes pulseRedShadow { 0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.4); } 70% { box-shadow: 0 0 0 10px rgba(239, 68, 68, 0); } 100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); } }

.report-footer { margin-top: 80px; display: flex; justify-content: space-between; align-items: flex-end; .sign-system { font-weight: 700; color: #94a3b8; } }
@keyframes fadeIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }

@media print { .sidebar, .ep-header, .report-btns { display: none !important; } .main-content { height: auto; overflow: visible; } .report-paper { box-shadow: none; padding: 40px; } }

/* Keep the original paper/report visual system, with true-result and empty states. */
.report-paper { max-width: calc(100% - 64px); }
.report-header .model-version { margin-top: 8px; font-size: 11px; overflow-wrap: anywhere; }
.scope-note { font-size: 13px; line-height: 1.8; color: #64748B; }
.empty-report { padding: 28px; text-align: center; background: #F8FAFC; border: 1px dashed #CBD5E1; border-radius: 8px; h2 { font-size: 19px; } p { font-size: 13px; line-height: 1.8; color: #64748B; } }
.report-empty { display: flex; justify-content: center; align-items: center; padding: 24px; color: #94A3B8; font-size: 13px; line-height: 1.8; text-align: center; border: 1px dashed #E2E8F0; border-radius: 6px; min-height: 80px; }
.worker-table .wt-header, .worker-table .wt-row { gap: 10px; }
.worker-table small { display: block; color: #64748B; font-size: 10px; line-height: 1.6; margin-top: 5px; font-weight: normal; }
.worker-table .w-score { color: #2563EB; font-weight: 600; overflow-wrap: anywhere; }
.chart-caption, .outcome-note { font-size: 10px; line-height: 1.7; color: #64748B; }
.chart-caption { margin: 8px 0 0; }
.outcome-note { display: block; }
.d-info { gap: 10px; .estimate { color: #2563EB; white-space: nowrap; } .withheld { color: #94A3B8; white-space: nowrap; } }
.report-footer { gap: 16px; flex-wrap: wrap; }
.report-btns { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.report-btns :deep(.el-button + .el-button) { margin-left: 0; }
@media print { .system-layout { display: block; height: auto; overflow: visible; background: #fff; } .report-view-wrapper { display: block; padding: 0; } .report-paper { max-width: none; width: 100%; } .report-section, .wt-row { break-inside: avoid; } .report-watermark { position: fixed; } }

</style>
