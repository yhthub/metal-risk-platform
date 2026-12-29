<template>
  <div class="prediction-layout">
    <Sidebar :default-active="mode === 'batch' ? '3-2' : '3-1'" />
    <main class="prediction-main">
      <header class="page-header"><NuxtLink to="/datainput" class="back-link">← 返回数据工作台</NuxtLink><span class="header-note">MODEL LAYER / 真实模型 · 本地体验</span></header>
      <div class="page-content">
        <section class="hero">
          <div><p class="eyebrow">NHANES · INDIVIDUAL ESTIMATION</p><h1>个体健康指标估计</h1><p>结合个人特征与全血铅、镉、总汞，同一次输入查看 12 项结局。</p></div>
          <div class="service-state" :class="{ ready: serviceStatus?.ready }"><span class="state-dot"></span><strong>{{ statusLoading ? '检查模型服务…' : serviceStatus?.ready ? '本地模型已就绪' : '模型暂不可用' }}</strong><small>{{ serviceStatus?.model_version || '等待服务状态' }}</small><button type="button" class="text-button" @click="refreshStatus" :disabled="statusLoading">重新检查</button></div>
        </section>
        <div v-if="serviceError || (serviceStatus && !serviceStatus.ready)" role="alert" class="notice error">{{ serviceError || serviceStatus?.reason || '请先配置并启动本地预测后端；本页不会使用模拟结果替代。' }}</div>
        <div class="notice scope"><strong>研究用途 · 非诊断</strong><span>{{ PREDICTION_SCOPE_NOTE }}</span></div>
        <nav class="mode-tabs" aria-label="预测方式"><button :class="{ active: mode === 'individual' }" @click="selectMode('individual')">单人指标估计</button><button :class="{ active: mode === 'batch' }" @click="selectMode('batch')">群体逐人估计</button></nav>
        <div class="workspace">
          <section class="panel input-panel">
            <div class="panel-heading"><div><span class="section-number">01</span><h2>核对本次输入</h2></div><button v-if="mode === 'individual'" type="button" class="secondary-button" :disabled="demoLoading || running" @click="fillDemo">{{ demoLoading ? '读取示例…' : '一键填充合成演示' }}</button></div>
            <div v-if="intakeNotice" class="notice info">{{ intakeNotice }}</div>
            <div v-if="demoNotice" class="notice info">{{ demoNotice }}</div>
            <form @submit.prevent="mode === 'batch' ? runBatch(0) : runPrediction()">
              <div v-if="mode === 'batch'" class="batch-context"><strong>{{ batchIntake?.filename || '当前导入数据集' }}</strong><p v-if="batchIntake?.file_id">已连接数据集 {{ batchIntake.file_id }}。逐人读取真实年龄、性别、BMI 和三种全血金属；每次最多计算 20 行。</p><p v-else>请先在数据工作台导入包含 BMI、年龄、性别和全血铅 / 镉 / 总汞的 NHANES 数据，再点击“运行指标估计”。</p><p>当前公开演示文件如缺少 BMI，会明确提示补充原始字段；不会推测或补造 BMI。批次样本、单位与分析物仍需下方逐项确认。</p><NuxtLink to="/datainput">返回群体数据导入 →</NuxtLink></div>
              <h3 v-if="mode === 'individual'" class="form-section-title">基本信息 <span>必填 6 项，不用未知值补零</span></h3>
              <div v-if="mode === 'individual'" class="basic-grid">
                <label class="field">对象编号（可选）<input v-model="draft.person.id" maxlength="100" placeholder="不建议填写姓名" /></label>
                <label class="field">年龄 / 岁<input v-model.number="draft.person.age" type="number" min="18" max="80" step="1" placeholder="18–80" /></label>
                <label class="field">生理性别（训练口径）<select v-model="draft.person.gender" @change="draft.person.gender_confirmed = false"><option :value="null">请选择 / 未知</option><option value="female">女性</option><option value="male">男性</option></select></label>
                <label class="field">BMI / kg·m⁻²<input v-model.number="draft.person.bmi" type="number" min="0" step="any" placeholder="实测 BMI" /></label>
              </div>
              <label v-if="mode === 'individual'" class="confirmation gender-check"><input v-model="draft.person.gender_confirmed" type="checkbox" :disabled="!draft.person.gender" />已核对性别，未沿用未确认的默认选项</label>
              <div class="metal-grid">
                <article v-for="metal in METAL_FIELDS" :key="metal.key" class="metal-card">
                  <div class="metal-heading"><strong>{{ metal.label }}</strong><span>{{ metal.key.toUpperCase() }}</span></div>
                  <label v-if="mode === 'individual'" class="field">测定浓度<input v-model.number="draft.person[metal.key]" type="number" min="0" step="any" placeholder="未测定请留空" /></label>
                  <div class="measurement-fields">
                    <label class="field">样本<select v-model="draft.measurements[metal.key].sample" @change="draft.measurements[metal.key].confirmed = false"><option value="">未确认</option><option value="whole_blood">全血</option><option value="serum">血清（不适用）</option><option value="urine">尿样（不适用）</option><option value="random_urine">随机尿（不适用）</option></select></label>
                    <label class="field">原始单位<select v-model="draft.measurements[metal.key].unit" @change="draft.measurements[metal.key].confirmed = false"><option value="">未确认</option><option v-for="unit in unitsFor(metal.key)" :key="unit" :value="unit">{{ unit.replace('ug', 'μg') }}</option></select></label>
                  </div>
                  <label class="field">分析物<select v-model="draft.measurements[metal.key].analyte" @change="draft.measurements[metal.key].confirmed = false"><option value="">未确认</option><option :value="metal.analyte">{{ metal.key === 'hg' ? '总汞（非甲基汞 / 无机汞）' : metal.key === 'pb' ? '铅' : '镉' }}</option><option value="other">其他 / 不明确（不适用）</option></select></label>
                  <label class="confirmation"><input v-model="draft.measurements[metal.key].confirmed" type="checkbox" />已核对样本、单位及分析物</label>
                </article>
              </div>
              <p class="field-note">模型仅接受全血。规范单位为铅 μg/dL、镉与总汞 μg/L；原始全血单位的换算由后端记录，不混用血清、尿样或肌酐校正值。80 岁为 NHANES 顶码，超过 80 岁不适用。</p>
              <details v-if="mode === 'individual'" class="optional-fields" open>
                <summary>补充个人因素 <span>可选 · 不清楚就保留未知</span></summary>
                <p class="field-note">采用 NHANES 原训练口径，不自动把中国学历、吸烟频次或当前饮酒频次转换为以下类别。</p>
                <div class="optional-grid">
                  <label class="field">教育程度<select v-model="draft.covariates.education"><option :value="null">未知 / 不匹配训练定义</option><option v-for="item in EDUCATION_OPTIONS" :key="item.value" :value="item.value">{{ item.label }}</option></select></label>
                  <label class="field">婚姻状况<select v-model="draft.covariates.marital"><option :value="null">未知</option><option v-for="item in MARITAL_OPTIONS" :key="item.value" :value="item.value">{{ item.label }}</option></select></label>
                  <label class="field">吸烟情况（终生 100 支口径）<select v-model="draft.covariates.smoking"><option :value="null">未知 / 未确认终生吸烟量</option><option v-for="item in SMOKING_OPTIONS" :key="item.value" :value="item.value">{{ item.label }}</option></select></label>
                  <label class="field">过去一年是否饮酒<select v-model="draft.covariates.alcohol_any_past_year"><option :value="null">未知</option><option :value="true">是</option><option :value="false">否</option></select></label>
                </div>
              </details>
              <div v-if="inputErrors.length" class="notice error" role="alert"><strong>本次输入尚不满足模型要求</strong><ul><li v-for="item in inputErrors" :key="item">{{ item }}</li></ul></div>
              <div v-if="predictionError" class="notice error" role="alert">{{ predictionError }}</div>
              <div class="form-actions"><button class="primary-button" type="submit" :disabled="running || !serviceStatus?.ready || (mode === 'batch' && !batchIntake?.file_id)">{{ running ? '正在运行真实模型…' : mode === 'batch' ? '运行本页逐人指标估计 →' : '运行 12 项指标估计 →' }}</button><span>修改任一输入后，旧结果立即失效，需重新计算。</span></div>
            </form>
          </section>
          <aside class="context-panel">
            <section class="panel model-card"><p class="eyebrow">当前接入</p><h2>NHANES 基础输入模型</h2><dl><div><dt>数据来源</dt><dd>美国 NHANES 2009–2018</dd></div><div><dt>模型版本</dt><dd>{{ serviceStatus?.model_version || '尚未读取' }}</dd></div><div><dt>运行方式</dt><dd>本地 CPU · 已训练梯度提升树</dd></div><div><dt>输入范围</dt><dd>6 项必填 + 可选个人因素</dd></div><div><dt>结局总数</dt><dd>{{ serviceStatus?.target_count ?? '—' }} 项</dd></div><div><dt>默认可估计</dt><dd>{{ serviceStatus?.estimate_target_count ?? '—' }} 项，其余保留不足提示</dd></div></dl></section>
            <section class="panel limits-card"><h3>这一页能回答什么？</h3><p>在给定个人特征和金属测定值下，估计当次血压、肾功能、糖脂代谢及肝酶指标。</p><h3>不能据此回答</h3><p>将来是否患病、是否中毒、哪种金属导致损伤、怎样用药，均不能由本模型判断。</p><p class="small-note">因果推理与干预推荐仍是独立原型，不作为本页模型的解释或自动医疗建议。</p></section>
            <div class="privacy-note">输入与结果仅保留在当前页面会话内，不写入浏览器持久存储。关闭或刷新后可能丢失；报告需主动下载。</div>
          </aside>
        </div>
        <section v-if="mode === 'individual' && lastResult" class="results-section" aria-live="polite">
          <div class="results-heading"><div><p class="eyebrow">02 / 真实计算结果</p><h2>{{ lastResult.person_id || '本次对象' }} · {{ availableCount }} 项可估计，{{ lastResult.results.length - availableCount }} 项暂不出值</h2><p>模型版本 {{ lastResult.model_version }} · {{ lastResult.profile }} 输入</p></div><NuxtLink to="/risk/report" class="primary-button">查看 / 下载本次报告 →</NuxtLink></div>
          <div v-if="lastResult.warnings?.length" class="notice info"><strong>输入与适用性提示</strong><ul><li v-for="warning in lastResult.warnings" :key="warning">{{ warning }}</li></ul></div>
<div class="outcome-grid"><article v-for="row in lastResult.results" :key="row.target" class="panel outcome-card" :class="{ withheld: !predictionHasValue(row) }"><div class="outcome-header"><h3>{{ row.label_zh }}</h3><span class="outcome-badge">{{ predictionStatusLabel(row) }}</span></div><template v-if="predictionHasValue(row)"><div class="estimate">{{ formatPredictionNumber(row.prediction) }} <span>{{ row.unit }}</span></div><div class="residual"><span>探索性残差范围</span><strong>{{ predictionIntervalLabel(row) }}</strong></div></template><template v-else><div class="withheld-title">暂不提供数值</div><p class="withheld-reason">{{ predictionReason(row) }}</p></template><div class="accuracy"><span>历史留出年份平均绝对误差</span><strong>{{ formatPredictionNumber(row.test_metrics?.MAE) }} {{ row.unit }}</strong><small>测试 R² {{ formatPredictionNumber(row.test_metrics?.R2, 3) }} · n={{ row.test_metrics?.n ?? '—' }}</small></div></article></div>
          <p class="results-footnote">{{ INTERVAL_NOTE }} 测试集平均误差是历史样本整体表现，不代表这一个人的真实误差；暂不出值不等于结果正常。</p>
        </section>
        <section v-else-if="mode === 'batch' && batchResult" class="results-section" aria-live="polite"><div class="results-heading"><div><p class="eyebrow">02 / 群体逐人真实估计</p><h2>本页 {{ batchResult.processed_records }} 行完成 · {{ batchResult.skipped_records }} 行因数据不足跳过</h2><p>共 {{ batchResult.total_records }} 条记录，本页第 {{ batchResult.offset + 1 }}–{{ batchResult.offset + batchResult.records.length }} 条；以下均为本页统计，不是全队列风险。</p></div><button class="secondary-button" @click="downloadBatch">下载本页结果 CSV</button></div><div v-if="batchResult.warnings?.length" class="notice info"><ul><li v-for="warning in batchResult.warnings" :key="warning">{{ warning }}</li></ul></div><div class="panel batch-table-panel"><div class="batch-table-heading"><label class="field">查看结局<select v-model="batchTarget"><option v-for="item in batchResult.summary" :key="item.target" :value="item.target">{{ item.label_zh }} / {{ item.unit }}</option></select></label><p>数值为当次指标估计，不作高危排序。</p></div><div class="table-scroll"><table><thead><tr><th>原始行号</th><th>对象编号</th><th>估计值 / 原单位</th><th>探索性残差范围</th><th>状态 / 不足原因</th></tr></thead><tbody><tr v-for="record in batchResult.records" :key="record.row_number"><td>{{ record.row_number }}</td><td>{{ record.person_id }}</td><td>{{ batchOutcome(record) && predictionHasValue(batchOutcome(record)!) ? formatPredictionNumber(batchOutcome(record)!.prediction) + ' ' + batchOutcome(record)!.unit : '—' }}</td><td>{{ batchOutcome(record) ? predictionIntervalLabel(batchOutcome(record)!) : '—' }}</td><td>{{ batchOutcome(record) ? predictionStatusLabel(batchOutcome(record)!) + (predictionHasValue(batchOutcome(record)!) ? '' : '：' + predictionReason(batchOutcome(record)!)) : record.reason || record.status }}</td></tr></tbody></table></div><div class="pagination"><button class="secondary-button" :disabled="running || batchResult.offset === 0" @click="runBatch(Math.max(0, batchResult.offset - 20))">上一页</button><span>本次仅下载当前已计算页，跳过记录保留原因</span><button class="secondary-button" :disabled="running || !batchResult.has_more" @click="runBatch(batchResult.offset + 20)">计算下一页</button></div></div><p class="results-footnote">{{ INTERVAL_NOTE }}</p></section>
        <section v-else class="panel empty-results"><span class="empty-icon">◎</span><div><h2>{{ running ? '正在根据本次输入计算' : '等待本次真实模型结果' }}</h2><p>{{ running ? '页面修改输入后会丢弃本次未完成请求，避免显示过期结果。' : '完成并确认全血测量信息后运行。页面不预置患病概率、高危名单或模拟归因图。' }}</p></div></section>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, watch } from 'vue'
import { EDUCATION_OPTIONS, INTERVAL_NOTE, MARITAL_OPTIONS, METAL_FIELDS, PREDICTION_SCOPE_NOTE, SMOKING_OPTIONS, batchPredictionCsv, buildPredictionRequest, clonePrediction, downloadPrediction, formatPredictionNumber, measurementErrors, predictionHasValue, predictionIntervalLabel, predictionReason, predictionStatusLabel } from '~/utils/riskPrediction'
import type { BatchPredictionResponse, MetalKey, PredictionResponse, PredictionStatus } from '~/utils/riskPrediction'
const api = useApi()
const route = useRoute()
const router = useRouter()
const { draft, intake, batchIntake, lastResult, invalidate, setResult } = usePredictionState()
function modeFromQuery(value: unknown): 'individual' | 'batch' {
  return value === 'batch' ? 'batch' : 'individual'
}
const mode = ref<'individual' | 'batch'>(modeFromQuery(route.query.mode))
const selectMode = async (next: 'individual' | 'batch') => {
  await router.push({ path: '/risk', query: { ...route.query, mode: next } })
}
const batchResult = ref<BatchPredictionResponse | null>(null)
const batchTarget = ref('sbp')
const batchOutcome = (record: BatchPredictionResponse['records'][number]) => record.results?.find(row => row.target === batchTarget.value)
const downloadBatch = () => { if (batchResult.value) downloadPrediction(batchPredictionCsv(batchResult.value), 'csv') }
const serviceStatus = ref<PredictionStatus | null>(null)
const statusLoading = ref(false)
const serviceError = ref('')
const inputErrors = ref<string[]>([])
const predictionError = ref('')
const demoNotice = ref('')
const intakeNotice = ref('')
const demoLoading = ref(false)
const running = ref(false)
const availableCount = computed(() => lastResult.value?.results.filter(predictionHasValue).length || 0)
const unitsFor = (key: MetalKey) => [...new Set(['ug/L', 'ug/dL', 'ng/mL', draft.value.measurements[key].unit].filter(Boolean))]
let requestSequence = 0
watch(draft, () => { requestSequence++; invalidate(); batchResult.value = null; inputErrors.value = []; predictionError.value = ''; demoNotice.value = ''; running.value = false }, { deep: true, flush: 'sync' })
watch(mode, () => { requestSequence++; running.value = false; predictionError.value = ''; inputErrors.value = []; for (const metal of METAL_FIELDS) draft.value.measurements[metal.key].confirmed = false }, { flush: 'sync' })
watch(() => route.query.mode, value => { mode.value = modeFromQuery(value) }, { flush: 'sync' })
watch(batchIntake, () => { batchResult.value = null; for (const metal of METAL_FIELDS) draft.value.measurements[metal.key].confirmed = false }, { deep: true })
async function refreshStatus() {
  if (statusLoading.value) return
  statusLoading.value = true
  serviceError.value = ''
  const response = await api.getPredictionStatus()
  if (response.success) serviceStatus.value = response.data as PredictionStatus
  else { serviceStatus.value = null; serviceError.value = response.error || '无法连接模型服务。' }
  statusLoading.value = false
}
async function fillDemo() {
  demoLoading.value = true
  const sequence = requestSequence
  const response = await api.getPredictionDemo()
  if (sequence !== requestSequence) { demoLoading.value = false; return }
  if (response.success && response.data?.payload) {
    draft.value = clonePrediction(response.data.payload)
    intake.value = null
    intakeNotice.value = ''
    demoNotice.value = response.data.notice || '这是显式合成演示数据，不是真实个人记录；结果由已训练模型实时计算。'
  } else predictionError.value = response.error || '未获取到演示输入；没有使用本地假数据替代。'
  demoLoading.value = false
}
async function runPrediction() {
  inputErrors.value = []
  predictionError.value = ''
  const { payload, errors } = buildPredictionRequest(draft.value)
  if (errors.length) { inputErrors.value = errors; return }
  if (!serviceStatus.value?.ready) { predictionError.value = '模型尚未就绪，请先检查后端状态。'; return }
  invalidate()
  const sequence = ++requestSequence
  running.value = true
  const response = await api.predictIndividual(payload)
  if (sequence !== requestSequence) return
  running.value = false
  if (response.success && Array.isArray(response.data?.results)) setResult(payload, response.data as PredictionResponse)
  else {
    const messages = Array.isArray(response.details) ? response.details.map((item: any) => (item.loc || []).join(' → ') + '：' + item.msg).join('；') : ''
    predictionError.value = messages || response.error || '模型计算失败。请核对输入；不会回退为模拟结果。'
  }
}
async function runBatch(offset: number) {
  inputErrors.value = measurementErrors(draft.value.measurements)
  predictionError.value = ''
  if (inputErrors.value.length || !batchIntake.value?.file_id) return
  if (!serviceStatus.value?.ready) { predictionError.value = '模型尚未就绪，请先检查后端状态。'; return }
  const sequence = ++requestSequence
  running.value = true
  const response = await api.predictBatch({ file_id: batchIntake.value.file_id, measurements: clonePrediction(draft.value.measurements), offset, limit: 20 })
  if (sequence !== requestSequence) return
  running.value = false
  if (response.success && Array.isArray(response.data?.records)) {
    batchResult.value = response.data as BatchPredictionResponse
    if (!batchResult.value.summary.some(item => item.target === batchTarget.value)) batchTarget.value = batchResult.value.summary[0]?.target || 'sbp'
  } else { batchResult.value = null; predictionError.value = response.error || '批次不满足模型输入要求，请回到数据工作台补充原始字段。' }
}
function applyIntakeContext() {
  // URL is the sole mode source. Old batch state must not override a new single-person visit.
  mode.value = modeFromQuery(route.query.mode)
  if (mode.value === 'individual' && intake.value) { intakeNotice.value = '已带入数据工作台本次录入值。请逐项核对测量口径，补充总汞分析物与性别确认；不一致的分类未自动映射。'; intake.value = null }
}
onMounted(() => {
  applyIntakeContext()
  refreshStatus()
})
onActivated(() => { applyIntakeContext(); refreshStatus() })
onDeactivated(() => { requestSequence++; running.value = false; demoLoading.value = false })
onBeforeUnmount(() => { requestSequence++ })
</script>

<style scoped>
.mode-tabs{display:flex;gap:6px;margin-bottom:20px;padding:5px;background:#eaf1f8;border:1px solid #dfe9f3;border-radius:9px;width:max-content}.mode-tabs button{border:0;background:transparent;color:#6f879d;font:inherit;font-size:12px;padding:10px 22px;border-radius:6px;cursor:pointer}.mode-tabs button.active{background:#fff;color:#2d7eb5;box-shadow:0 2px 6px #355c7a09;font-weight:600}.batch-context{background:#f5f9fd;border:1px solid #e0ebf4;border-radius:9px;padding:18px;margin-bottom:22px;font-size:12px;line-height:1.8;color:#607f99}.batch-context strong{font-size:14px;overflow-wrap:anywhere}.batch-context p{font-size:11px;color:#8096a9;margin:9px 0}.batch-context a{font-size:11px;color:#267fbd;text-decoration:none}.batch-table-panel{padding:22px}.batch-table-heading{display:flex;align-items:center;justify-content:space-between;margin-bottom:20px}.batch-table-heading .field{max-width:300px;width:100%}.batch-table-heading p{font-size:11px;color:#93a4b4}.table-scroll{overflow-x:auto;border:1px solid #e2ebf4;border-radius:7px}.table-scroll table{border-collapse:collapse;width:100%;font-size:11px}.table-scroll th{background:#f3f8fc;color:#65849e;text-align:left;padding:13px 14px;white-space:nowrap}.table-scroll td{border-top:1px solid #eaf0f6;padding:14px;color:#647e96;line-height:1.8}.table-scroll td:last-child{max-width:280px}.pagination{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:20px}.pagination span{font-size:11px;color:#95a6b5}
*{box-sizing:border-box}.prediction-layout{display:flex;height:100vh;overflow:hidden;background:#f5f8fc;color:#17324f;font-family:Inter,'Microsoft YaHei',sans-serif}.prediction-main{flex:1;min-width:0;overflow-y:auto}.page-header{height:70px;display:flex;align-items:center;justify-content:space-between;padding:0 32px;border-bottom:1px solid #e1eaf4;background:#fff}.back-link{font-size:14px;color:#345a7c;text-decoration:none;font-weight:600}.header-note{font-size:12px;color:#8295aa;letter-spacing:.5px}.page-content{max-width:1600px;margin:auto;padding:32px clamp(24px,3vw,52px) 44px}.hero{display:flex;justify-content:space-between;align-items:center;gap:24px;margin-bottom:24px}.eyebrow{font-size:11px;letter-spacing:1.8px;font-weight:700;color:#2a78b7;margin:0 0 10px}h1{font-size:30px;letter-spacing:.5px;margin:0 0 12px;color:#132d49}.hero p:not(.eyebrow){margin:0;color:#6b8096;font-size:14px}.service-state{position:relative;min-width:240px;padding:16px 18px 14px 34px;background:#fff;border:1px solid #dfe8f2;border-radius:12px;display:grid;gap:7px;font-size:13px}.service-state small{color:#73869a;font-size:11px;overflow-wrap:anywhere}.state-dot{position:absolute;top:20px;left:17px;width:8px;height:8px;border-radius:50%;background:#c19a50}.ready .state-dot{background:#318a72}.text-button{background:none;border:0;padding:0;text-align:left;color:#267dbd;font:inherit;cursor:pointer;font-size:12px}.notice{padding:14px 18px;border-radius:9px;font-size:12px;line-height:1.8;margin:0 0 18px;overflow-wrap:anywhere}.notice strong{display:block}.notice ul{margin:5px 0 0;padding-left:18px}.notice.scope{background:#edf5fd;color:#426486;border:1px solid #d9e9f8;display:flex;gap:20px}.notice.scope strong{white-space:nowrap;color:#24669d}.notice.error{background:#fff4f2;color:#9a453a;border:1px solid #f0d5d0}.notice.info{background:#f2f8fd;color:#446683;border:1px solid #deebf5}.workspace{display:grid;grid-template-columns:minmax(0,1fr) 280px;gap:22px;align-items:start}.panel{border:1px solid #dee8f3;background:#fff;border-radius:14px;box-shadow:0 4px 18px #24456704}.input-panel{padding:25px}.panel-heading{display:flex;align-items:center;justify-content:space-between;gap:14px;border-bottom:1px solid #e9f0f7;padding-bottom:22px;margin-bottom:22px}.panel-heading>div{display:flex;align-items:center;gap:12px}h2{font-size:18px;margin:0}.section-number{font-size:11px;color:#267fbd;background:#ecf5fd;padding:7px;border-radius:7px;font-weight:700}.primary-button,.secondary-button{font:inherit;font-size:13px;border-radius:7px;padding:12px 17px;cursor:pointer;display:inline-flex;text-decoration:none;align-items:center;justify-content:center;white-space:nowrap}.primary-button{border:1px solid #217bbb;background:#217bbb;color:white;font-weight:600}.secondary-button{border:1px solid #c9dded;background:#f3f9fe;color:#2679b5;font-size:12px}button:disabled{cursor:not-allowed;opacity:.5}.form-section-title{font-size:14px;margin:0 0 18px}.form-section-title span{font-weight:400;font-size:11px;color:#899aad;margin-left:12px}.basic-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}.field{display:flex;flex-direction:column;gap:8px;font-size:12px;font-weight:600;min-width:0}.field input,.field select{width:100%;min-width:0;border:1px solid #d7e1ec;border-radius:6px;background:#fff;color:#2a4b69;padding:10px 9px;font:inherit;font-size:12px;height:38px;outline:none}.field input:focus,.field select:focus{border-color:#579fd0;box-shadow:0 0 0 2px #579fd014}.field input::placeholder{color:#9aabba}.confirmation{font-size:11px;display:flex;gap:6px;align-items:flex-start;line-height:1.6;color:#60778d;font-weight:400}.confirmation input{accent-color:#267fbd;margin:2px 0 0;flex-shrink:0}.gender-check{margin:13px 0 23px}.metal-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.metal-card{background:#fbfdff;border:1px solid #e0ebf5;border-radius:10px;padding:16px 13px;display:grid;gap:14px}.metal-heading{display:flex;align-items:center;justify-content:space-between;font-size:13px}.metal-heading span{font-size:10px;letter-spacing:1px;color:#85a1b8;background:#ecf4fa;border-radius:5px;padding:4px 6px}.measurement-fields{display:grid;grid-template-columns:1fr 1fr;gap:8px}.metal-card .field{font-size:11px}.metal-card .field select{font-size:11px}.field-note{font-size:11px;color:#7c90a4;line-height:1.9;margin:16px 0 20px}.optional-fields{border-top:1px solid #e6eef6;padding-top:20px;margin:24px 0}.optional-fields summary{font-size:14px;font-weight:600;cursor:pointer}.optional-fields summary span{font-size:11px;color:#8ba0b3;font-weight:400;margin-left:12px}.optional-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 16px}.form-actions{display:flex;align-items:center;gap:17px;border-top:1px solid #e6eef6;padding-top:22px;margin-top:24px}.form-actions span{font-size:11px;color:#8195a8;line-height:1.8}.context-panel{display:grid;gap:18px}.model-card,.limits-card{padding:23px 20px}.model-card h2{font-size:16px}.model-card dl{margin:19px 0 0}.model-card dl>div{padding:12px 0;border-bottom:1px solid #edf2f7;display:grid;gap:7px}.model-card dl>div:last-child{border:0;padding-bottom:0}dt{color:#8b9caf;font-size:11px}dd{font-size:12px;margin:0;line-height:1.8;overflow-wrap:anywhere}.limits-card h3{font-size:13px;margin:0 0 10px}.limits-card h3:not(:first-child){margin-top:20px}.limits-card p{font-size:12px;color:#73879c;line-height:1.9;margin:0}.limits-card .small-note{font-size:11px;padding-top:15px;margin-top:15px;border-top:1px dashed #dce6f0}.privacy-note{font-size:11px;line-height:1.9;padding:0 9px;color:#91a0b0}.results-section{margin-top:34px}.results-heading{display:flex;justify-content:space-between;align-items:center;gap:20px;margin-bottom:22px}.results-heading h2{font-size:20px}.results-heading p:not(.eyebrow){font-size:12px;color:#8092a6;margin:10px 0 0}.outcome-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}.outcome-card{padding:22px;display:flex;flex-direction:column;min-height:245px}.outcome-header{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}.outcome-header h3{font-size:14px;margin:0;line-height:1.8}.outcome-badge{font-size:10px;white-space:nowrap;border:1px solid #d6e7f5;background:#f1f8fd;color:#4f8bb8;border-radius:4px;padding:4px 6px}.estimate{font-size:34px;font-weight:700;letter-spacing:-1px;margin-top:20px;color:#246fa6}.estimate span{font-size:12px;font-weight:400;letter-spacing:0;margin-left:5px;color:#8093a4}.residual{font-size:10px;margin:12px 0 18px;color:#9aabbb;display:grid;gap:6px}.residual strong{font-size:12px;font-weight:400;color:#5e7891}.accuracy{border-top:1px solid #eaf0f6;padding-top:13px;font-size:10px;color:#94a3b3;display:grid;gap:5px;margin-top:auto}.accuracy strong{font-size:12px;color:#617d97;font-weight:500}.accuracy small{font-size:10px;color:#9aa9b8}.withheld{background:#fcfdfe;box-shadow:none}.withheld .outcome-badge{background:#f5f3ed;color:#9d855e;border-color:#eae4d8}.withheld-title{margin-top:22px;font-weight:600;font-size:19px;color:#8c9bad}.withheld-reason{font-size:11px;line-height:1.8;color:#94a0ae;margin:12px 0 18px}.results-footnote{font-size:11px;color:#8294a7;line-height:1.9;margin-top:20px}.empty-results{display:flex;gap:20px;align-items:center;padding:28px;margin-top:24px}.empty-icon{font-size:42px;color:#b6d0e3}.empty-results h2{font-size:15px;color:#68849d}.empty-results p{font-size:12px;line-height:1.8;color:#98a7b7;margin:10px 0 0}@media(min-width:1750px){.workspace{grid-template-columns:minmax(0,1fr) 310px}.outcome-grid{grid-template-columns:repeat(4,minmax(0,1fr))}}@media(max-width:1350px){.workspace{grid-template-columns:minmax(0,1fr) 245px;gap:16px}.page-content{padding:24px}.input-panel{padding:20px}.basic-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.metal-grid{gap:9px}.metal-card{padding:14px 9px}.measurement-fields{grid-template-columns:1fr}.outcome-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:1100px){.workspace{grid-template-columns:1fr}.context-panel{grid-template-columns:1fr 1fr}.privacy-note{grid-column:1/-1}.hero{align-items:flex-start}.header-note{display:none}.metal-grid{gap:14px}.measurement-fields{grid-template-columns:1fr 1fr}}
</style>
