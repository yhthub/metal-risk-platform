// Module-level checks execute the page's actual transfer and review handlers.
// No model calls, storage, files, credentials or external data.
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const vue = require('vue')
const root = path.resolve(__dirname, '..')
const pnpm = path.join(root, 'node_modules/.pnpm')
const ts = require(path.join(pnpm, fs.readdirSync(pnpm).find(name => name.startsWith('typescript@')), 'node_modules/typescript'))
const compile = source => ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
const plain = value => JSON.parse(JSON.stringify(value))
const risk = {}
vm.runInNewContext(compile(fs.readFileSync(path.join(root, 'app/utils/riskPrediction.ts'), 'utf8')), { exports: risk })
function select(page, names, watchReview = false) {
  const sfc = fs.readFileSync(path.join(root, 'app/pages', page, 'index.vue'), 'utf8')
  const script = sfc.match(/<script setup[^>]*>([\s\S]*?)<\/script>/)[1]
  const syntax = ts.createSourceFile('setup.ts', script, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
  const nodes = syntax.statements.filter(node =>
    (ts.isFunctionDeclaration(node) && names.includes(node.name.text))
    || (ts.isVariableStatement(node) && node.declarationList.declarations.some(item => names.includes(item.name.getText(syntax))))
    || (watchReview && node.getText(syntax).startsWith('watch(inputDialog,')))
  return compile(nodes.map(node => node.getText(syntax)).join('\n') + '\nglobalThis.page = {' + names.join(',') + '}')
}
const transfer = select('datainput', [
  'cleanedSourceFile', 'isCleanedDemo', 'verifiedSample', 'batchWithoutBmi', 'importGroupDemo', 'goToRiskWarning',
  'intakeGeneration', 'groupDemoInfo', 'groupDemoError', 'groupDashboardRef', 'fillGroupDemo'
])
const review = select('risk', [
  'reviewDraft', 'inputDialog', 'inputErrors', 'runAfterReview', 'reviewEpoch', 'batchReviewErrors', 'prepareBatchSpec', 'confirmInputs'
], true)
const draft = () => {
  const d = risk.createPredictionDraft('DEMO-SYNTHETIC-001')
  Object.assign(d.person, { age: 41, gender: 'female', gender_confirmed: true, bmi: 22, pb: 1.2, cd: 0.5, hg: 1.7 })
  for (const { key, unit, analyte } of risk.METAL_FIELDS) d.measurements[key] = { sample: 'whole_blood', unit, analyte, confirmed: true }
  return d
}
function context(override = {}) {
  const calls = []
  const fixture = {
    import_result: { file_id: 'FILE-1234abcd', total_records: 20, analysis_records: 20, outcome_id: 'blood_pressure', columns: ['SEQN', 'BMX_J__BMXBMI'] },
    provenance: { id: 'nhanes_2017_2018_risk_demo_20', rows: 20 },
    measurements: draft().measurements
  }
  const predictionState = {
    inputRevision: vue.ref(9), draft: vue.ref(draft()), intake: vue.ref(draft()), batchIntake: vue.ref(null),
    cohortWarningThreshold: vue.ref(75), cohortWarningDemoPreset: vue.ref({ file_id: 'FILE-old' }),
    markIntakeChanged() {}, invalidate: () => calls.push('invalidate'), acceptInputSource: mode => calls.push(mode)
  }
  const scope = vm.createContext({
    clinicalPreview: false,
    ...risk, createParticipantCode: () => 'P-012345678901', ...vue,
    isAnalyzing: vue.ref(false), groupDemoRunning: vue.ref(false), showDashboard: vue.ref(true),
    formData: vue.ref({ mode: 'batch' }), selectedFile: vue.ref(null), fullSampleLoading: vue.ref(true),
    uploadResult: vue.ref(fixture.import_result), groupDemoSource: vue.ref(fixture.provenance),
    analysisData: vue.ref({ kpis: { total_records: 20 }, metadata: { file_id: 'FILE-1234abcd' } }),
    importPredictionBatchDemo: async () => ({ success: true, data: plain(fixture) }),
    getDatasetAnalysis: async file_id => ({ success: true, data: { kpis: { total_records: 20 }, metadata: { file_id } } }),
    predictionState, navigateTo: url => calls.push(url), ElMessage: { warning: () => calls.push('warning'), success() {} },
    dataAnalysisRevision: vue.ref(null), controlsBusy: vue.ref(false), mode: vue.ref('batch'), epoch: 2,
    ElMessageBox: { confirm: async () => true }, batchImportError: vue.ref(''),
    selectedOutcomeId: vue.ref('blood_pressure'), currentStep: vue.ref(1), formatNumber: String, initBatchECharts() {},
    draft: predictionState.draft, intakeNeedsTransfer: vue.ref(false),
    acceptInputSource: predictionState.acceptInputSource, startReasoning: () => calls.push('run'),
    ...override
  })
  return { calls, fixture, scope, predictionState }
}
test('only the exact, verified 20-row demo can bring pre-confirmed measurement metadata to risk', async () => {
  const { scope, calls, predictionState } = context()
  vm.runInContext(transfer, scope)
  await scope.page.fillGroupDemo(true)
  assert.equal(scope.page.groupDemoError.value, '')
  await scope.page.goToRiskWarning()
  assert.deepEqual(calls, ['invalidate', 'batch', '/risk?mode=batch'])
  assert.equal(scope.dataAnalysisRevision.value, predictionState.inputRevision.value)
  assert.deepEqual(plain(predictionState.draft.value.measurements), plain(draft().measurements))
  assert.equal(predictionState.draft.value.person.age, null)
  assert.equal(predictionState.intake.value, null)
  assert.equal(predictionState.cohortWarningThreshold.value, 80)
  assert.equal(predictionState.cohortWarningDemoPreset.value, null)
  scope.uploadResult.value.file_id = 'FILE-99999999'
  scope.analysisData.value.metadata.file_id = 'FILE-99999999'
  await scope.page.goToRiskWarning()
  assert.equal(predictionState.batchIntake.value.provenance.kind, 'upload')
  assert.ok(Object.values(predictionState.draft.value.measurements).every(m => !m.confirmed))
})
test('a mismatched summary or wrong measurement does not count as a verified sample', async () => {
  for (const change of ['file', 'unit', 'bmi', 'rows']) {
    const { scope, fixture } = context()
    vm.runInContext(transfer, scope)
    if (change === 'file') scope.getDatasetAnalysis = async () => ({ success: true, data: { metadata: { file_id: 'FILE-1234ffff' }, kpis: { total_records: 20 } } })
    if (change === 'unit') fixture.measurements.pb.unit = 'ug/L'
    if (change === 'bmi') fixture.import_result.columns = ['SEQN']
    if (change === 'rows') fixture.provenance.rows = 300
    assert.equal((await scope.page.importGroupDemo()).success, false)
  }
})
test('a cleaned synthetic file keeps its source label and awaits independent measurement review', async () => {
  const { scope, calls, predictionState } = context()
  vm.runInContext(transfer, scope)
  scope.selectedFile.value = { marker: 'same-File' }
  scope.page.cleanedSourceFile.value = scope.selectedFile.value
  scope.groupDemoSource.value = null
  await scope.page.goToRiskWarning()
  assert.equal(predictionState.batchIntake.value.provenance.kind, 'synthetic-cleaned')
  assert.ok(Object.values(predictionState.draft.value.measurements).every(m => !m.confirmed))
  calls.length = 0
  scope.uploadResult.value.columns = ['SEQN']
  await scope.page.goToRiskWarning()
  assert.deepEqual(calls, ['warning'], 'A missing BMI column cannot trigger analysis')
})
test('review is transactional, rejects stale or nonstandard units, and never confirms on autofill', async () => {
  const { scope, calls } = context()
  vm.runInContext(review, scope)
  const page = scope.page
  const saved = plain(scope.draft.value)
  page.inputDialog.value = true
  page.prepareBatchSpec()
  assert.ok(Object.values(page.reviewDraft.value.measurements).every(m => !m.confirmed))
  await page.confirmInputs()
  assert.ok(page.inputErrors.value.length)
  assert.deepEqual(plain(scope.draft.value), saved)
  page.inputDialog.value = false
  page.inputDialog.value = true
  page.reviewDraft.value.measurements.pb.unit = 'ug/L'
  await page.confirmInputs()
  assert.match(page.inputErrors.value.join(' '), /批次单位/)
  assert.deepEqual(plain(scope.draft.value), saved)
  scope.epoch++
  await page.confirmInputs()
  assert.match(page.inputErrors.value.join(' '), /当前输入已变化/)
  assert.deepEqual(calls, [])
})
test('unchanged review keeps current results, changed demo uses its own identifier before a requested analysis', async () => {
  const { scope, calls } = context({ mode: vue.ref('individual') })
  vm.runInContext(review, scope)
  const page = scope.page
  page.inputDialog.value = true
  await page.confirmInputs()
  assert.deepEqual(calls, [])
  page.inputDialog.value = true
  page.reviewDraft.value.person.bmi = 24
  page.runAfterReview.value = true
  await page.confirmInputs()
  assert.equal(page.inputDialog.value, false)
  assert.equal(scope.draft.value.person.id, 'DEMO-012345678901')
  assert.equal(scope.draft.value.person.bmi, 24)
  assert.deepEqual(calls, ['individual', 'run'])
})
