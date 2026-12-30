/** Exercise the intake component with synthetic files and stubbed API responses. */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const vue = require('vue')
const sfc = fs.readFileSync(path.join(__dirname, '../app/pages/datainput/index.vue'), 'utf8')
const script = sfc.slice(sfc.indexOf('useHead({ title:'), sfc.indexOf('</script>'))
const flags = { mode: 'batch', fileId: 'FILE-aaaaaaaa' }
const batch = (file_id, total_records = 20) => ({
  file_id, total_records, analysis_records: total_records - 1, outcome_id: 'blood_pressure',
  columns: ['SEQN', 'BMX_J__BMXBMI']
})
const summary = data => ({
  metadata: { ...data },
  kpis: { total_records: data.total_records, analysis_records: data.analysis_records }
})
const candidate = () => new File(['SEQN\n102'], 'private-user-file.csv')
function setup({ clinicalPreview = true, existing = true, receipt = existing ? flags : null, confirm, upload, analyze } = {}) {
  const calls = { changes: [], confirms: [], files: [], summaries: [], routes: [], charts: 0, transfers: [] }
  const record = {
    planReady: vue.ref(!!receipt), inputRevision: vue.ref(3),
    analysisCompletion: vue.ref(receipt), analysisMode: vue.ref(receipt?.mode || null),
    notes: vue.ref(receipt ? 'existing notes' : null),
    markIntakeChanged(mode) {
      calls.changes.push(mode)
      this.planReady.value = false
      this.analysisCompletion.value = this.notes.value = null
      this.inputRevision.value++
    },
    invalidate() { calls.transfers.push('invalidate') },
    setIntake() { calls.transfers.push('setIntake') },
    acceptInputSource(mode) { calls.transfers.push(mode) },
    batchIntake: vue.ref(null), intake: vue.ref(null), draft: vue.ref(null),
    cohortWarningDemoPreset: vue.ref(null), cohortWarningThreshold: vue.ref(75)
  }
  const incoming = batch('FILE-bbbbbbbb', 9)
  const context = vm.createContext({
    ...vue, File, window: { removeEventListener() {} }, echarts: {},
    onMounted() {}, onBeforeUnmount() {}, onActivated() {}, onDeactivated() {},
    useHead() {}, PRODUCT_SHORT_NAME: 'test', useRouter: () => ({ replace() {} }),
    useRoute: () => ({ path: '/datainput', query: { mode: 'batch' } }),
    useRuntimeConfig: () => ({ public: { clinicalPreview } }),
    useState: (_, init) => vue.ref(init()), usePredictionState: () => record,
    createParticipantCode: () => 'P-000000000001', createPredictionDraft: () => ({}),
    createIndividualMetadata: () => ({ pb: {}, hg: {}, cd: {} }),
    parseMeasurement: value => ({ value }), MEASUREMENTS: [],
    buildIndividualProfile: () => ({ counts: { invalid: 0 } }),
    renderBatchAnalysisCharts() { calls.charts++; return [] },
    ElMessageBox: { async confirm(message) {
      calls.confirms.push(message)
      if (confirm) await confirm()
    } },
    ElMessage: { warning() {}, error() {}, success() {}, info() {} },
    navigateTo(url) { calls.routes.push(url) },
    useApi: () => ({
      async uploadBatchData(file, outcome) {
        calls.files.push({ name: file.name, outcome, contents: await file.text() })
        return upload ? upload(incoming) : { success: true, data: incoming }
      },
      async getDatasetAnalysis(id) {
        calls.summaries.push(id)
        return analyze ? analyze(summary(incoming)) : { success: true, data: summary(incoming) }
      }
    })
  })
  vm.runInContext(script + '\nglobalThis.page = { formData, selectedFile, stagedBatch, setSelectedFile, uploadResult, analysisData, activeSource, batchImportError, showDashboard, handleModeChange, runAnalysis, goToRiskWarning, pauseCharts, isAnalyzing, groupDemoSource, cancelBatch, isCleanedDemo, reviewCount, currentStep }', context)
  const p = context.page
  if (existing) {
    const original = batch(flags.fileId)
    p.uploadResult.value = original
    p.analysisData.value = summary(original)
    p.groupDemoSource.value = { id: 'nhanes_2017_2018_risk_demo_20', rows: 20 }
    p.showDashboard.value = true
    p.currentStep.value = 2
  }
  return { p, calls, record }
}
function retained({ p, calls, record }) {
  assert.equal(p.uploadResult.value.file_id, flags.fileId)
  assert.equal(p.analysisData.value.metadata.file_id, flags.fileId)
  assert.equal(p.groupDemoSource.value.rows, 20)
  assert.match(p.activeSource.value, /NHANES.*FILE-aaaaaaaa/)
  assert.equal(p.selectedFile.value, null)
  assert.equal(record.planReady.value, true)
  assert.equal(record.notes.value, 'existing notes')
  assert.deepEqual(calls.changes, [])
  assert.deepEqual(calls.transfers, [])
}
test('empty or invalid files cannot erase a prior analysis and opening it again reuses its receipt', async () => {
  const ctx = setup()
  const { p, calls } = ctx
  for (const file of [new File([], 'empty.csv'), new File(['a'], 'wrong.xls')]) {
    p.setSelectedFile(file)
    assert.equal(p.stagedBatch.value, null)
    assert.ok(p.batchImportError.value)
    retained(ctx)
  }
  assert.equal(calls.files.length, 0)
  await p.goToRiskWarning()
  assert.deepEqual(calls.routes, ['/risk?mode=batch'])
  retained(ctx)
})
test('malformed CSV, failed request and mismatched summaries never replace the old batch', async () => {
  for (const overrides of [
    { upload: () => ({ success: false, error: '列名不完整' }) },
    { upload: () => { throw Error('aborted') } },
    { upload: () => ({ success: true, data: batch(flags.fileId) }) },
    { upload: () => ({ success: true, data: batch('FILE-cccccccc', 0) }) },
    { analyze: () => ({ success: false }) },
    { analyze: data => { data.metadata.file_id = flags.fileId; return { success: true, data } } },
    { analyze: data => { data.metadata.outcome_id = 'other'; return { success: true, data } } },
    { analyze: data => { data.kpis.analysis_records++; return { success: true, data } } },
    { analyze: data => { delete data.metadata.total_records; return { success: true, data } } }
  ]) {
    const ctx = setup(overrides)
    const { p, calls } = ctx
    p.setSelectedFile(candidate())
    retained(ctx)
    assert.equal(p.stagedBatch.value.file.name, '群体数据.csv')
    await p.goToRiskWarning()
    assert.deepEqual(calls.routes, [])
    await p.runAnalysis()
    assert.equal(p.stagedBatch.value, null)
    assert.ok(p.batchImportError.value)
    assert.equal(p.showDashboard.value, true)
    assert.equal(p.isAnalyzing.value, false)
    assert.deepEqual(calls.confirms, [])
    retained(ctx)
  }
})
test('confirmation follows validation and cancellation leaves both charts and notes intact', async () => {
  const ctx = setup({ confirm: () => { throw Error('cancel') } })
  const { p, calls } = ctx
  p.setSelectedFile(candidate())
  await p.runAnalysis()
  assert.deepEqual(calls.summaries, ['FILE-bbbbbbbb'])
  assert.match(calls.confirms[0], /FILE-bbbbbbbb.*FILE-aaaaaaaa.*干预补充信息/)
  assert.match(p.batchImportError.value, /取消/)
  assert.equal(p.stagedBatch.value, null)
  retained(ctx)
})
test('valid candidate replaces the old workflow exactly once after explicit confirmation', async () => {
  const wait = Promise.withResolvers()
  const entered = Promise.withResolvers()
  const ctx = setup({ confirm: () => { entered.resolve(); return wait.promise } })
  const { p, calls, record } = ctx
  p.setSelectedFile(candidate(), true)
  const task = p.runAnalysis()
  await entered.promise
  await p.runAnalysis()
  retained(ctx)
  wait.resolve()
  await task
  assert.deepEqual(calls.files, [{ name: '群体数据.csv', outcome: 'blood_pressure', contents: 'SEQN\n102' }])
  assert.deepEqual(calls.changes, ['batch'])
  assert.equal(record.notes.value, null)
  assert.equal(p.isCleanedDemo.value, true)
  assert.equal(p.groupDemoSource.value, null)
  assert.equal(p.analysisData.value.metadata.file_id, 'FILE-bbbbbbbb')
  assert.equal(p.uploadResult.value.file_id, 'FILE-bbbbbbbb')
  assert.equal(calls.charts, 1)
  assert.equal(p.batchImportError.value, '')
  await p.goToRiskWarning()
  assert.equal(record.batchIntake.value.provenance.kind, 'synthetic-cleaned')
})
test('changing mode, leaving a page and a late confirmation cannot adopt staged data', async () => {
  const wait = Promise.withResolvers()
  const entered = Promise.withResolvers()
  const ctx = setup({ confirm: () => { entered.resolve(); return wait.promise } })
  const { p } = ctx
  p.setSelectedFile(candidate())
  p.handleModeChange('single')
  p.formData.value.singleData.age = 48
  assert.equal(p.stagedBatch.value, null)
  retained(ctx)
  p.handleModeChange('batch')
  assert.equal(p.showDashboard.value, true)
  assert.equal(p.currentStep.value, 2)
  p.setSelectedFile(candidate())
  const task = p.runAnalysis()
  await entered.promise
  p.pauseCharts()
  wait.resolve()
  await task
  retained(ctx)
  assert.equal(p.isAnalyzing.value, false)
  assert.equal(p.stagedBatch.value, null)
})
test('only explicit handoff can replace a prior batch by a different individual', async () => {
  const ctx = setup({ confirm: () => { throw Error('cancel') } })
  const { p, calls } = ctx
  p.handleModeChange('single')
  p.formData.value.singleData.age = 51
  p.showDashboard.value = true
  await p.goToRiskWarning()
  assert.match(calls.confirms[0], /FILE-aaaaaaaa.*干预补充信息/)
  assert.deepEqual(calls.routes, [])
  retained(ctx)
})
test('a prior individual result is protected even if the batch dashboard has no rows yet', async () => {
  const { p, calls, record } = setup({ existing: false, receipt: { mode: 'individual', personId: 'P-000000000002' }, confirm: () => { throw Error('cancel') } })
  p.setSelectedFile(candidate())
  await p.runAnalysis()
  assert.match(calls.confirms[0], /单人风险分析 P-000000000002/)
  assert.equal(record.notes.value, 'existing notes')
  assert.equal(p.uploadResult.value, null)
  assert.deepEqual(calls.changes, [])
})
test('first import skips confirmation, and nonclinical mode keeps immediate file selection', async () => {
  for (const clinicalPreview of [true, false]) {
    const { p, calls } = setup({ existing: false, clinicalPreview })
    p.setSelectedFile(candidate())
    assert.equal(!!p.stagedBatch.value, clinicalPreview)
    assert.equal(!!p.selectedFile.value, !clinicalPreview)
    await p.runAnalysis()
    assert.deepEqual(calls.confirms, [])
    assert.equal(p.uploadResult.value.file_id, 'FILE-bbbbbbbb')
    assert.deepEqual(calls.changes, ['batch'])
  }
})
test('blood pressure review counts distinguish verified zero from missing data', () => {
  const { p } = setup()
  assert.equal(p.reviewCount(0), '0 人')
  assert.equal(p.reviewCount(6), '6 人')
  for (const missing of [null, undefined, NaN, -1]) assert.equal(p.reviewCount(missing), '待核实')
  assert.match(sfc, /v-if="clinicalPreview" class="batch-review"/)
  assert.match(sfc, /reviewCount\(analysisData\?\.kpis\.hypertension_count\)/)
  assert.match(sfc, /reviewCount\(analysisData\?\.kpis\.severe_count\)/)
  assert.match(sfc, /两组人员可能重叠/)
})
