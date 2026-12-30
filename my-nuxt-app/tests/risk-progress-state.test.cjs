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
const functions = new Set(['cancelPlanFlow', 'clearCurrentExplanation', 'dashboardMatchesRequest', 'refreshSelectedDashboard', 'runBatch', 'closeIndividualDetail', 'runPlanExperience', 'resetStaleGroupDemoThreshold'])
const selected = syntax.statements.filter(node => ts.isFunctionDeclaration(node) && functions.has(node.name.text)
  || ts.isVariableStatement(node) && node.declarationList.declarations.some(item => item.name.getText(syntax) === 'handleFileRemove')
  || ts.isExpressionStatement(node) && ts.isCallExpression(node.expression) && (node.expression.expression.getText(syntax) === 'onDeactivated'
    || node.expression.expression.getText(syntax) === 'watch' && ['draft', 'mode', 'batchIntake'].includes(node.expression.arguments[0]?.getText(syntax))))
const progress = source.match(/\/\/ RISK_PROGRESS_STATE_START[\s\S]*?\/\/ RISK_PROGRESS_STATE_END/)[0]
const pageCode = code(progress + '\n' + selected.map(node => node.getText(syntax)).join('\n')
  + '\nglobalThis.page = { analysisProgressState, requestDurationMs, cancelPlanFlow, refreshSelectedDashboard, runBatch, closeIndividualDetail, handleFileRemove, runPlanExperience };')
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
  for (const { key, unit, analyte } of risk.METAL_FIELDS) value.measurements[key] = { sample: 'whole_blood', unit, analyte, confirmed: true }
  return value
}
const outcomes = () => targets.map(target => ({ target, label_zh: target, unit: 'mmHg', prediction: target === 'sbp' ? 120 : null, status: target === 'sbp' ? 'EXPLORATORY_ESTIMATE' : 'INSUFFICIENT_VALIDATED_ACCURACY' }))
const dashboard = target => ({ success: true, data: { input: input(), prediction: { person_id: 'P-000001', status: 'ESTIMATES_NOT_DIAGNOSES', results: outcomes() }, charts: { target, explanation: { status: 'AVAILABLE' }, dose_response: { status: 'AVAILABLE' }, joint_response: { status: 'AVAILABLE' } } } })
function batch(skipped = false) {
  const n = skipped ? 0 : 1
  return { success: true, data: { file_id: 'FILE-aabbccdd', complete: true, analysis_scope: 'all_uploaded_records', offset: 0, limit: 1, has_more: false, total_records: 1, processed_records: n, skipped_records: 1 - n,
    records: [{ row_number: 1, person_id: 'P-000001', status: skipped ? 'INPUT_NOT_ELIGIBLE' : 'ESTIMATES_NOT_DIAGNOSES', input: skipped ? undefined : input(), results: skipped ? null : outcomes() }],
    summary: targets.map(target => { const count = !skipped && target === 'sbp' ? 1 : 0; return { target, unit: 'mmHg', estimated_count: count, withheld_count: n - count, mean_prediction: count ? 120 : null, statistics: { n: count, mean: count ? 120 : null } } }) } }
}
function deferred() { let resolve; const promise = new Promise(done => { resolve = done }); return { promise, resolve } }
function fakeClock() {
  let time = 0, sequence = 0
  const timers = new Map()
  return {
    now: () => time,
    schedule: (callback, delay) => { const id = ++sequence; timers.set(id, { callback, at: time + delay }); return id },
    clear: id => timers.delete(id),
    advance: ms => { time += ms; for (const [id, timer] of [...timers]) if (timer.at <= time) { timers.delete(id); timer.callback() } },
    pending: () => timers.size,
  }
}
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve() }
function setup(t, overrides = {}, minimumMs = 0) {
  const scope = vue.effectScope()
  t.after(() => scope.stop())
  const clock = fakeClock()
  let deactivate
  const ctx = {
    ref: vue.ref, watch: vue.watch, nextTick: vue.nextTick, active: true, epoch: 0, suppressSelection: false,
    createRiskPresentationCycle: () => utility('riskPresentation').createRiskPresentationCycle({ minimumMs, ...clock }),
    isReasoning: vue.ref(false), mode: vue.ref('individual'), selectedTarget: vue.ref('sbp'), selectedRow: vue.ref(null),
    draft: vue.ref(input()), intake: vue.ref(null), batchIntake: vue.ref({ file_id: 'FILE-aabbccdd' }),
    intakeNeedsTransfer: vue.ref(false), inputErrors: vue.ref([]), inputDialog: vue.ref(false), predictionError: vue.ref(''),
    dashboard: vue.ref(null), lastRequest: vue.ref(null), lastResult: vue.ref(null), lastDashboardRequest: vue.ref(null),
    cohortResult: vue.ref(null), batchResult: vue.ref(null), showIndividualDetail: vue.ref(false), requestLogs: vue.ref([]),
    serviceStatus: vue.ref({ ready: true }), planExperienceId: vue.ref(3), planExperienceError: vue.ref(''), demoLoading: vue.ref(false),
    planExperienceRunning: false, groupDemoLoading: vue.ref(false), planExperienceStage: vue.ref('checking'),
    planReady: vue.ref(false), analysisCompletion: vue.ref(null), serviceError: vue.ref(''), refreshStatus: async () => {},
    isPlanExperienceCurrent: id => ctx.planExperienceId.value === id, router: { replace: async () => {} },
    importGroupDemo: async () => context.page.runBatch(), applyingGroupDemo: false, demoNotice: vue.ref(''),
    cohortWarningDemoPreset: vue.ref(null), cohortWarningThreshold: vue.ref(80), METAL_FIELDS: risk.METAL_FIELDS,
    clearCharts() {}, resizeCharts() {}, cancelPlanExperience() {}, initDashboardCharts: async () => {},
    onDeactivated: callback => { deactivate = callback }, window: { removeEventListener() {} },
    analysisInputFingerprint: utility('planWorkflow').analysisInputFingerprint,
    captureAnalysis: () => null, markAnalysisComplete: () => null, clonePrediction: clone,
    participantCode: risk.participantCode, createParticipantCode: risk.createParticipantCode, createPredictionDraft: risk.createPredictionDraft,
    predictionHasValue: risk.predictionHasValue, measurementErrors: () => [], cohortResponseError: cohort.cohortResponseError,
    chartReason: () => '保留原因', targetOptions: targets.map(value => ({ value, label: value })),
    api: { getPredictionDashboard: async ({ target }) => dashboard(target), predictCohort: async () => batch() },
    ...overrides,
  }
  ctx.invalidate = () => { for (const key of ['dashboard', 'lastRequest', 'lastResult', 'lastDashboardRequest', 'cohortResult', 'batchResult', 'selectedRow']) ctx[key].value = null }
  ctx.markInputChanged = ctx.invalidate
  ctx.setResult = (request, result) => { ctx.lastRequest.value = clone(request); ctx.lastResult.value = clone(result) }
  const context = vm.createContext(ctx)
  scope.run(() => vm.runInContext(pageCode, context))
  return { context, clock, ...context.page, deactivate: () => deactivate() }
}

test('a different person, changed values, missing measurements or inconsistent indicators cannot earn a receipt', async t => {
  for (const damage of [
    d => { d.prediction.person_id = 'P-000002' },
    d => { d.input.person.id = 'P-000002' },
    d => { d.input.person.pb = 10 },
    d => { d.input.measurements.pb.unit = 'ug/L' },
    d => { d.input.covariates.education = 'college_or_above' },
    d => { delete d.input.measurements },
    d => { d.prediction.results[0].unit = 'kPa' },
    d => { d.prediction.results[0] = d.prediction.results[1] },
    d => { d.charts.target = 'dbp' },
    d => { d.charts.explanation = undefined },
  ]) {
    const response = dashboard('sbp')
    damage(response.data)
    let receipts = 0
    const state = setup(t, { api: { getPredictionDashboard: async () => response }, markAnalysisComplete: () => { receipts++ } })
    await state.refreshSelectedDashboard(input())
    assert.equal(state.analysisProgressState.value, 'error')
    assert.equal(state.context.dashboard.value, null)
    assert.equal(state.context.lastResult.value, null)
    assert.equal(receipts, 0)
  }
})
test('a thrown transport error releases the progress state without granting a receipt', async t => {
  const state = setup(t, { api: { getPredictionDashboard: async () => { throw new Error('offline') } } })
  await state.refreshSelectedDashboard(input())
  assert.equal(state.analysisProgressState.value, 'error')
  assert.equal(state.context.isReasoning.value, false)
  assert.equal(state.context.lastResult.value, null)
})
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

test('fast responses remain private through 3999ms and publish once at the four-second boundary', async t => {
  for (const mode of ['individual', 'batch']) {
    const response = deferred()
    let receipts = 0
    const state = setup(t, { mode: vue.ref(mode), markAnalysisComplete: () => { receipts++ }, api: { getPredictionDashboard: () => response.promise, predictCohort: () => response.promise } }, 4000)
    const run = mode === 'batch' ? state.runBatch() : state.refreshSelectedDashboard(input())
    state.clock.advance(180)
    response.resolve(mode === 'batch' ? batch() : dashboard('sbp')); await flush()
    assert.equal(state.analysisProgressState.value, 'finishing')
    assert.equal(state.requestDurationMs.value, 180)
    assert.equal(state.context.isReasoning.value, true)
    assert.equal(state.context.dashboard.value, null)
    assert.equal(state.context.cohortResult.value, null)
    assert.equal(receipts, 0)
    state.clock.advance(3819); await flush()
    assert.equal(state.analysisProgressState.value, 'finishing')
    assert.equal(receipts, 0)
    state.clock.advance(1); await run
    assert.equal(state.analysisProgressState.value, 'success')
    assert.equal(state.context.isReasoning.value, false)
    assert.equal(receipts, 1)
    assert.equal(state.requestDurationMs.value, 180, 'The API duration must not include the display minimum')
    assert.equal(state.clock.pending(), 0)
  }
})

test('a request lasting four seconds or longer finishes immediately without a second wait', async t => {
  for (const duration of [4000, 5200]) {
    const response = deferred()
    const state = setup(t, { api: { getPredictionDashboard: () => response.promise } }, 4000)
    const run = state.refreshSelectedDashboard(input())
    state.clock.advance(duration); response.resolve(dashboard('sbp')); await run
    assert.equal(state.analysisProgressState.value, 'success')
    assert.equal(state.requestDurationMs.value, duration)
    assert.equal(state.clock.pending(), 0)
  }
})

test('failure bypasses the minimum and clears activity immediately', async t => {
  for (const mode of ['individual', 'batch']) {
    const response = deferred()
    const state = setup(t, { mode: vue.ref(mode), api: { getPredictionDashboard: () => response.promise, predictCohort: () => response.promise } }, 4000)
    const run = mode === 'batch' ? state.runBatch() : state.refreshSelectedDashboard(input())
    state.clock.advance(90); response.resolve({ success: false, error: '服务失败' }); await run
    assert.equal(state.analysisProgressState.value, 'error')
    assert.equal(state.requestDurationMs.value, 90)
    assert.equal(state.context.isReasoning.value, false)
    assert.equal(state.clock.pending(), 0)
  }
})

test('cancel, source edits, mode changes and KeepAlive departure release a finishing wait without publishing', async t => {
  for (const mode of ['individual', 'batch']) for (const action of ['cancelPlanFlow', 'deactivate', 'handleFileRemove', 'editInput', 'changeMode']) {
    let receipts = 0
    const state = setup(t, { mode: vue.ref(mode), markAnalysisComplete: () => { receipts++ } }, 4000)
    const run = mode === 'batch' ? state.runBatch() : state.refreshSelectedDashboard(input())
    await flush()
    assert.equal(state.analysisProgressState.value, 'finishing')
    assert.equal(state.clock.pending(), 1)
    if (action === 'editInput') state.context.draft.value.person.age++
    else if (action === 'changeMode') state.context.mode.value = mode === 'batch' ? 'individual' : 'batch'
    else state[action]()
    await run
    assert.equal(state.analysisProgressState.value, ['cancelPlanFlow', 'deactivate'].includes(action) ? 'interrupted' : 'idle')
    assert.equal(state.context.isReasoning.value, false)
    assert.equal(state.clock.pending(), 0)
    state.clock.advance(5000); await flush()
    assert.equal(receipts, 0)
    assert.equal(state.context.dashboard.value, null)
    assert.equal(state.context.cohortResult.value, null)
  }
})

test('a new target cancels the old finishing cycle without shortening or stopping the new cycle', async t => {
  const state = setup(t, {}, 4000)
  const first = state.refreshSelectedDashboard(input())
  await flush()
  state.clock.advance(100)
  state.context.selectedTarget.value = 'dbp'
  const second = state.refreshSelectedDashboard(input())
  await first; await flush()
  assert.equal(state.analysisProgressState.value, 'finishing')
  assert.equal(state.context.isReasoning.value, true)
  state.clock.advance(3900); await flush()
  assert.equal(state.analysisProgressState.value, 'finishing', 'The old 4-second boundary cannot release target B')
  assert.equal(state.context.dashboard.value, null)
  state.clock.advance(100); await second
  assert.equal(state.analysisProgressState.value, 'success')
  assert.equal(state.context.dashboard.value.charts.target, 'dbp')
})

test('the one-click plan journey waits for the same presentation cycle and never navigates after cancellation', async t => {
  for (const cancelled of [false, true]) {
    const visits = []
    const state = setup(t, { mode: vue.ref('batch'), router: { replace: async route => { visits.push(route) } } }, 4000)
    state.context.markAnalysisComplete = () => { state.context.planReady.value = true; state.context.analysisCompletion.value = { mode: 'batch', sequence: 1 } }
    const journey = state.runPlanExperience()
    await flush()
    assert.equal(state.analysisProgressState.value, 'finishing')
    assert.equal(state.context.planExperienceRunning, true)
    assert.deepEqual(visits, [])
    state.clock.advance(3999); await flush()
    assert.deepEqual(visits, [])
    if (cancelled) state.cancelPlanFlow()
    else state.clock.advance(1)
    await journey
    assert.deepEqual(visits, cancelled ? [] : ['/plan'])
    assert.equal(state.context.planExperienceRunning, false)
    assert.equal(state.clock.pending(), 0)
  }
})

test('the production presentation minimum defaults to four seconds and cancelled waits settle', async () => {
  const clock = fakeClock()
  const presentation = utility('riskPresentation').createRiskPresentationCycle(clock)
  const ticket = presentation.start()
  assert.equal(presentation.remaining(ticket), 4000)
  const waiting = presentation.finish(ticket)
  presentation.cancel()
  assert.equal(await waiting, false)
  assert.equal(clock.pending(), 0)
})

test('progress panel opens on each request, collapses only success and keeps failures visible', async t => {
  const source = fs.readFileSync(path.join(root, 'app/components/RiskAnalysisProgress.vue'), 'utf8')
  const script = compiler.parse(source).descriptor.scriptSetup.content
  const props = vue.reactive({ status: 'idle', entries: [], scope: 'individual', error: '', requestDurationMs: null })
  const scope = vue.effectScope(); t.after(() => scope.stop())
  const context = vm.createContext({ exports: {}, require: () => ({ ...vue, useId: () => 'test-progress' }), defineProps: () => props })
  scope.run(() => vm.runInContext(code(script + '\nglobalThis.panel = { expanded, cycle, title, caption, running };'), context))
  props.status = 'running'; props.entries = ['已提交请求']; await vue.nextTick()
  assert.equal(context.panel.expanded.value, true)
  context.panel.expanded.value = false
  props.entries = ['已提交新的目标请求']; await vue.nextTick()
  assert.equal(context.panel.expanded.value, true)
  assert.equal(context.panel.cycle.value, 2)
  props.status = 'finishing'; props.requestDurationMs = 180; await vue.nextTick()
  assert.equal(context.panel.expanded.value, true)
  assert.equal(context.panel.running.value, true)
  assert.equal(context.panel.cycle.value, 2, 'Finishing continues the same animation cycle')
  assert.match(context.panel.title.value, /整理分析结果/)
  props.status = 'success'; await vue.nextTick()
  assert.equal(context.panel.expanded.value, false)
  assert.match(context.panel.caption.value, /0\.2 秒/, 'Only actual API elapsed time is displayed')
  for (const status of ['error', 'interrupted']) {
    props.status = status; await vue.nextTick()
    assert.equal(context.panel.expanded.value, true)
  }
  props.status = 'idle'; await vue.nextTick()
  assert.equal(context.panel.expanded.value, false)
})
