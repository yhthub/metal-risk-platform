/** Real page/component state transitions with deferred transport; no model or browser calls. */
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const { webcrypto } = require('node:crypto')
const vue = require('vue')
const root = path.resolve(__dirname, '..')
const pnpm = path.join(root, 'node_modules/.pnpm')
const dependency = (prefix, name) => require(path.join(pnpm, fs.readdirSync(pnpm).find(item => item.startsWith(prefix)), 'node_modules', name))
const ts = dependency('typescript@', 'typescript')
const compiler = dependency('@vue+compiler-sfc@', '@vue/compiler-sfc')
const source = fs.readFileSync(path.join(root, 'app/pages/risk/index.vue'), 'utf8')
const script = compiler.parse(source).descriptor.scriptSetup.content
const syntax = ts.createSourceFile('risk.ts', script, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
const code = value => ts.transpileModule(value, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText
const functions = new Set(['cancelPlanFlow', 'clearCurrentExplanation', 'refreshSelectedDashboard', 'runBatch', 'closeIndividualDetail'])
const selected = syntax.statements.filter(node => ts.isFunctionDeclaration(node) && functions.has(node.name.text)
  || ts.isVariableStatement(node) && node.declarationList.declarations.some(item => item.name.getText(syntax) === 'handleFileRemove')
  || ts.isExpressionStatement(node) && ts.isCallExpression(node.expression) && node.expression.expression.getText(syntax) === 'onDeactivated')
const progress = source.match(/\/\/ RISK_PROGRESS_STATE_START[\s\S]*?\/\/ RISK_PROGRESS_STATE_END/)[0]
const pageCode = code(progress + '\n' + selected.map(node => node.getText(syntax)).join('\n')
  + '\nglobalThis.page = { analysisProgressState, cancelPlanFlow, refreshSelectedDashboard, runBatch, closeIndividualDetail, handleFileRemove };')
const loaded = new Map()
function utility(name) {
  name = name.replace(/^\.\//, '').replace(/^~\/utils\//, '').replace(/\.ts$/, '')
  if (loaded.has(name)) return loaded.get(name)
  const exports = {}
  loaded.set(name, exports)
  vm.runInNewContext(code(fs.readFileSync(path.join(root, 'app/utils', name + '.ts'), 'utf8')), { exports, require: utility, crypto: webcrypto })
  return exports
}
const risk = utility('riskPrediction')
const cohort = utility('riskCohort')
const clone = value => JSON.parse(JSON.stringify(value))
const targets = ['sbp', 'dbp', 'creatinine', 'bun', 'urate', 'uacr', 'hba1c', 'cholesterol', 'hdl', 'alt', 'ast', 'ggt']
function input() {
  const value = clone(risk.createPredictionDraft('P-000001'))
  Object.assign(value.person, { id: 'P-000001', age: 45, gender: 'male', gender_confirmed: true, bmi: 24, pb: 1, cd: .3, hg: 1 })
  for (const metal of ['pb', 'cd', 'hg']) value.measurements[metal].confirmed = true
  return value
}
const outcomes = () => targets.map(target => ({ target, label_zh: target, unit: 'mmHg', prediction: target === 'sbp' ? 120 : null, status: target === 'sbp' ? 'EXPLORATORY_ESTIMATE' : 'INSUFFICIENT_VALIDATED_ACCURACY' }))
const dashboard = target => ({ success: true, data: { input: input(), prediction: { person_id: 'P-000001', results: outcomes() }, charts: { target, explanation: { status: 'AVAILABLE' }, dose_response: { status: 'AVAILABLE' }, joint_response: { status: 'AVAILABLE' } } } })
function batch(skipped = false) {
  const n = skipped ? 0 : 1
  return { success: true, data: { file_id: 'FILE-aabbccdd', complete: true, analysis_scope: 'all_uploaded_records', offset: 0, limit: 1, has_more: false, total_records: 1, processed_records: n, skipped_records: 1 - n,
    records: [{ row_number: 1, person_id: 'P-000001', status: skipped ? 'INPUT_NOT_ELIGIBLE' : 'ESTIMATES_NOT_DIAGNOSES', input: skipped ? undefined : input(), results: skipped ? null : outcomes() }],
    summary: targets.map(target => { const count = !skipped && target === 'sbp' ? 1 : 0; return { target, estimated_count: count, withheld_count: n - count, statistics: { n: count } } }) } }
}
function deferred() { let resolve; const promise = new Promise(done => { resolve = done }); return { promise, resolve } }
function setup(t, overrides = {}) {
  const scope = vue.effectScope()
  t.after(() => scope.stop())
  let deactivate
  const ctx = {
    ref: vue.ref, watch: vue.watch, nextTick: vue.nextTick, active: true, epoch: 0, suppressSelection: false,
    isReasoning: vue.ref(false), mode: vue.ref('individual'), selectedTarget: vue.ref('sbp'), selectedRow: vue.ref(null),
    draft: vue.ref(input()), intake: vue.ref(null), batchIntake: vue.ref({ file_id: 'FILE-aabbccdd' }),
    intakeNeedsTransfer: vue.ref(false), inputErrors: vue.ref([]), inputDialog: vue.ref(false), predictionError: vue.ref(''),
    dashboard: vue.ref(null), lastRequest: vue.ref(null), lastResult: vue.ref(null), lastDashboardRequest: vue.ref(null),
    cohortResult: vue.ref(null), batchResult: vue.ref(null), showIndividualDetail: vue.ref(false), requestLogs: vue.ref([]),
    serviceStatus: vue.ref({ ready: true }), planExperienceId: vue.ref(3), planExperienceError: vue.ref(''), demoLoading: vue.ref(false),
    clearCharts() {}, resizeCharts() {}, cancelPlanExperience() {}, initDashboardCharts: async () => {},
    onDeactivated: callback => { deactivate = callback }, window: { removeEventListener() {} },
    captureAnalysis: () => null, markAnalysisComplete: () => null, clonePrediction: clone,
    participantCode: risk.participantCode, createParticipantCode: risk.createParticipantCode, createPredictionDraft: risk.createPredictionDraft,
    predictionHasValue: risk.predictionHasValue, measurementErrors: () => [], cohortResponseError: cohort.cohortResponseError,
    chartReason: () => '保留原因', targetOptions: targets.map(value => ({ value, label: value })),
    api: { getPredictionDashboard: async ({ target }) => dashboard(target), predictCohort: async () => batch() },
    ...overrides,
  }
  ctx.invalidate = () => { for (const key of ['dashboard', 'lastRequest', 'lastResult', 'lastDashboardRequest', 'cohortResult', 'batchResult', 'selectedRow']) ctx[key].value = null }
  ctx.setResult = (request, result) => { ctx.lastRequest.value = clone(request); ctx.lastResult.value = clone(result) }
  const context = vm.createContext(ctx)
  scope.run(() => vm.runInContext(pageCode, context))
  return { context, ...context.page, deactivate: () => deactivate() }
}

test('a successful individual request transitions running to success without an interrupted transient', async t => {
  const response = deferred()
  const state = setup(t, { api: { getPredictionDashboard: () => response.promise } })
  const seen = []
  const stop = vue.watch(state.analysisProgressState, value => seen.push(value), { flush: 'sync' }); t.after(stop)
  const run = state.refreshSelectedDashboard(input())
  assert.equal(state.analysisProgressState.value, 'running')
  response.resolve(dashboard('sbp')); await run
  assert.deepEqual(seen, ['running', 'success'])
  assert.equal(state.context.isReasoning.value, false)
  assert.equal(state.context.requestLogs.value.length, 5)
})

test('cancelling or leaving invalidates a pending result and cannot become success on a late response', async t => {
  for (const [action, mode] of ['cancelPlanFlow', 'deactivate'].flatMap(action => ['individual', 'batch'].map(mode => [action, mode]))) {
    const response = deferred()
    const state = setup(t, { mode: vue.ref(mode), api: { getPredictionDashboard: () => response.promise, predictCohort: () => response.promise } })
    const run = mode === 'batch' ? state.runBatch() : state.refreshSelectedDashboard(input())
    state[action]()
    assert.equal(state.analysisProgressState.value, 'interrupted')
    response.resolve(mode === 'batch' ? batch() : dashboard('sbp')); await run
    assert.equal(state.analysisProgressState.value, 'interrupted')
    assert.equal(state.context.dashboard.value, null)
    assert.equal(state.context.cohortResult.value, null)
    assert.equal(state.context.requestLogs.value.length, 2)
  }
})

test('late target A cannot stop target B activity or replace target B result', async t => {
  const first = deferred(), second = deferred()
  const state = setup(t, { api: { getPredictionDashboard: ({ target }) => target === 'sbp' ? first.promise : second.promise } })
  const a = state.refreshSelectedDashboard(input())
  state.context.selectedTarget.value = 'dbp'
  const b = state.refreshSelectedDashboard(input())
  first.resolve(dashboard('sbp')); await a
  assert.equal(state.analysisProgressState.value, 'running')
  assert.equal(state.context.isReasoning.value, true)
  assert.equal(state.context.dashboard.value, null)
  second.resolve(dashboard('dbp')); await b
  assert.equal(state.analysisProgressState.value, 'success')
  assert.equal(state.context.dashboard.value.charts.target, 'dbp')
})

test('clearing source resets the process to idle and discards the late result', async t => {
  const response = deferred()
  const state = setup(t, { api: { getPredictionDashboard: () => response.promise } })
  const run = state.refreshSelectedDashboard(input())
  state.handleFileRemove()
  assert.equal(state.analysisProgressState.value, 'idle')
  assert.equal(state.context.requestLogs.value.length, 0)
  response.resolve(dashboard('sbp')); await run
  assert.equal(state.analysisProgressState.value, 'idle')
  assert.equal(state.context.dashboard.value, null)
})

test('failed individual inspection does not borrow success from an existing cohort', async t => {
  const state = setup(t, { mode: vue.ref('batch'), showIndividualDetail: vue.ref(true), cohortResult: vue.ref(batch().data), api: { getPredictionDashboard: async () => ({ success: false, error: '服务暂不可用' }) } })
  await state.refreshSelectedDashboard(input())
  assert.equal(state.analysisProgressState.value, 'error')
  assert(state.context.cohortResult.value)
  assert.equal(state.context.dashboard.value, null)
  assert.match(state.context.requestLogs.value.at(-1), /服务暂不可用/)
  state.closeIndividualDetail()
  assert.equal(state.analysisProgressState.value, 'success')
  assert.match(state.context.requestLogs.value[0], /群体视角/)
})

test('full-cohort and all-skipped processing can finish without creating a personal dashboard', async t => {
  for (const skipped of [false, true]) {
    const state = setup(t, { mode: vue.ref('batch'), api: { predictCohort: async () => batch(skipped) } })
    await state.runBatch()
    assert.equal(state.analysisProgressState.value, 'success')
    assert.equal(state.context.isReasoning.value, false)
    assert.equal(state.context.dashboard.value, null)
    assert.equal(state.context.cohortResult.value.processed_records, skipped ? 0 : 1)
  }
})

test('batch failure remains an error rather than an interrupted or completed run', async t => {
  const state = setup(t, { mode: vue.ref('batch'), api: { predictCohort: async () => ({ success: false, error: '请求超时' }) } })
  await state.runBatch()
  assert.equal(state.analysisProgressState.value, 'error')
  assert.equal(state.context.isReasoning.value, false)
  assert.equal(state.context.cohortResult.value, null)
  assert.match(state.context.requestLogs.value.at(-1), /请求超时/)
})

test('progress panel opens on each request, collapses only success and keeps failures visible', async t => {
  const source = fs.readFileSync(path.join(root, 'app/components/RiskAnalysisProgress.vue'), 'utf8')
  const script = compiler.parse(source).descriptor.scriptSetup.content
  const props = vue.reactive({ status: 'idle', entries: [], scope: 'individual', error: '' })
  const scope = vue.effectScope(); t.after(() => scope.stop())
  const context = vm.createContext({ exports: {}, require: () => ({ ...vue, useId: () => 'test-progress' }), defineProps: () => props })
  scope.run(() => vm.runInContext(code(script + '\nglobalThis.panel = { expanded, cycle };'), context))
  props.status = 'running'; props.entries = ['已提交请求']; await vue.nextTick()
  assert.equal(context.panel.expanded.value, true)
  context.panel.expanded.value = false
  props.entries = ['已提交新的目标请求']; await vue.nextTick()
  assert.equal(context.panel.expanded.value, true)
  assert.equal(context.panel.cycle.value, 2)
  props.status = 'success'; await vue.nextTick()
  assert.equal(context.panel.expanded.value, false)
  for (const status of ['error', 'interrupted']) {
    props.status = status; await vue.nextTick()
    assert.equal(context.panel.expanded.value, true)
  }
  props.status = 'idle'; await vue.nextTick()
  assert.equal(context.panel.expanded.value, false)
})
