/** Analysis-to-plan boundaries. Synthetic fixtures only; no network or model calls. */
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const root = path.resolve(__dirname, '..')
const pnpm = path.join(root, 'node_modules/.pnpm')
const ts = require(path.join(pnpm, fs.readdirSync(pnpm).find(name => name.startsWith('typescript@')), 'node_modules/typescript'))
const modules = new Map()
const clone = value => JSON.parse(JSON.stringify(value))
function load(name) {
  name = name.replace(/^~\/utils\//, '').replace(/^\.\//, '')
  if (modules.has(name)) return modules.get(name)
  const exports = {}
  modules.set(name, exports)
  const code = ts.transpileModule(fs.readFileSync(path.join(root, 'app/utils', name + '.ts'), 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS }, reportDiagnostics: true,
  })
  assert.equal(code.diagnostics.length, 0)
  vm.runInNewContext(code.outputText, { exports, require: load, crypto: require('node:crypto').webcrypto, setTimeout() {} })
  return exports
}
const workflow = load('planWorkflow')
const { cohortResponseError } = load('riskCohort')
const targets = ['sbp', 'dbp', 'serum_creatinine_mg_dl', 'bun_mg_dl', 'uric_acid_mg_dl', 'uacr_mg_g',
  'hba1c_percent', 'total_cholesterol_mg_dl', 'hdl_cholesterol_mg_dl', 'alt_u_l', 'ast_u_l', 'ggt_u_l']
const completedAt = '2026-11-12T08:00:00.000Z'
function draft(id = 'DEMO-SYNTHETIC-001') {
  return {
    person: { id, age: 45, gender: 'male', gender_confirmed: true, bmi: 25, pb: 1.5, cd: .4, hg: 1.2 },
    measurements: {
      pb: { sample: 'whole_blood', unit: 'ug/dL', analyte: 'lead', confirmed: true },
      cd: { sample: 'whole_blood', unit: 'ug/L', analyte: 'cadmium', confirmed: true },
      hg: { sample: 'whole_blood', unit: 'ug/L', analyte: 'total_mercury', confirmed: true },
    },
    covariates: { education: 'high_school_ged', marital: 'married', smoking: 'less_than_100_lifetime', alcohol_any_past_year: false },
  }
}
function source(mode = 'individual') {
  return { mode, inputRevision: 3, draft: draft(), batchIntake: mode === 'batch' ? { file_id: 'FILE-1234abcd' } : null }
}
function outcomes(value = 123) {
  return targets.map(target => ({ target, label_zh: target, unit: target === 'sbp' || target === 'dbp' ? 'mmHg' : 'test-unit', status: 'EXPLORATORY_ESTIMATE', prediction: value }))
}
function single(input = draft()) {
  return { model_version: 'fixture-model', run_id: 'fixed-training-run', profile: 'basic', person_id: input.person.id,
    status: 'ESTIMATES_NOT_DIAGNOSES', scope: 'synthetic unit test', results: outcomes(), warnings: [] }
}
function cohort(count = 3) {
  const records = Array.from({ length: count }, (_, i) => ({ row_number: i + 1, person_id: 'P-' + String(i + 1).padStart(6, '0'),
    status: 'ESTIMATES_NOT_DIAGNOSES', input: draft('P-' + String(i + 1).padStart(6, '0')), results: outcomes(i) }))
  return { model_version: 'fixture-model', run_id: 'fixed-training-run', profile: 'basic', file_id: 'FILE-1234abcd',
    status: 'ESTIMATES_NOT_DIAGNOSES', complete: true, analysis_scope: 'all_uploaded_records',
    total_records: count, processed_records: count, skipped_records: 0, limit: count, offset: 0, has_more: false, records,
    summary: targets.map(target => ({ target, label_zh: target, unit: target === 'sbp' || target === 'dbp' ? 'mmHg' : 'test-unit', estimated_count: count, withheld_count: 0,
      mean_prediction: (count - 1) / 2, statistics: { n: count, mean: (count - 1) / 2, median: (count - 1) / 2, q1: 0, q3: 2, min: 0, max: 2, std: 1 } })), warnings: [] }
}
function complete(input, result) {
  return workflow.completeAnalysis(workflow.createAnalysisTicket(input), input, result, 7, completedAt)
}

test('direct links and query flags cannot substitute for a completed analysis receipt', () => {
  const input = source()
  assert.equal(workflow.isAnalysisCompletionCurrent(null, input, single()), false)
  const query = { from: 'risk', mode: 'individual', complete: true, ready: true, person: 'SZ-105' }
  assert.equal(workflow.isAnalysisCompletionCurrent(query, input, single()), false)
  const invalid = source(); invalid.draft.person.bmi = null; invalid.query = query
  assert.equal(workflow.createAnalysisTicket(invalid), null)
  assert.equal(workflow.analysisInputFingerprint({ ...input, query }), workflow.analysisInputFingerprint(input))
})

test('a genuine single result produces a receipt for that input and keeps true zero estimates', () => {
  const input = source(), result = single(input.draft)
  result.results.forEach(item => { item.status = 'INSUFFICIENT_VALIDATED_ACCURACY'; item.prediction = null })
  Object.assign(result.results[0], { status: 'EXPLORATORY_ESTIMATE', prediction: 0 })
  const receipt = complete(input, result)
  assert.ok(receipt)
  assert.equal(receipt.mode, 'individual')
  assert.equal(receipt.personId, input.draft.person.id)
  assert.equal(receipt.estimatedCount, 1)
  assert.equal(receipt.participantCount, 1)
  assert.equal(receipt.sequence, 7)
  assert.equal(receipt.completedAt, completedAt)
  assert.equal(workflow.isAnalysisCompletionCurrent(receipt, input, result), true)
})

test('late responses cannot complete a changed revision, identity, measurement or covariate', () => {
  const input = source(), result = single(input.draft), ticket = workflow.createAnalysisTicket(input)
  for (const mutate of [x => x.inputRevision++, x => { x.draft.person.id = 'P-000999' },
    x => x.draft.person.pb++, x => { x.draft.measurements.pb.unit = 'ug/L' },
    x => { x.draft.measurements.pb.confirmed = false }, x => { x.draft.covariates.smoking = 'current' }]) {
    const changed = clone(input); mutate(changed)
    assert.equal(workflow.completeAnalysis(ticket, changed, result, 8, completedAt), null)
  }
})

test('single results reject another person, partial targets, duplicate targets and unavailable numbers', () => {
  const input = source()
  for (const mutate of [r => { r.person_id = 'P-000999' }, r => r.results.pop(),
    r => { r.results[1].target = r.results[0].target },
    r => r.results.forEach(item => { item.status = 'INSUFFICIENT_VALIDATED_ACCURACY'; item.prediction = 999 }),
    r => r.results.forEach(item => { item.prediction = NaN })]) {
    const result = single(input.draft); mutate(result)
    assert.equal(complete(input, result), null)
  }
})

test('full cohort processing produces a batch receipt without inventing an individual occupational profile', () => {
  const input = source('batch'), result = cohort()
  input.draft.person = { id: 'P-000999', age: null, gender: null, gender_confirmed: false, bmi: null, pb: null, cd: null, hg: null }
  assert.equal(cohortResponseError(result), null)
  const receipt = complete(input, result)
  assert.ok(receipt)
  assert.equal(receipt.mode, 'batch')
  assert.equal(receipt.fileId, result.file_id)
  assert.equal(receipt.personId, undefined)
  assert.equal(receipt.estimatedCount, 36)
  assert.equal(receipt.participantCount, 3)
  assert.equal(workflow.isAnalysisCompletionCurrent(receipt, input, result), true)
})

test('a completed but entirely skipped cohort never becomes plan-ready', () => {
  const input = source('batch'), result = cohort()
  result.records = result.records.map(row => ({ row_number: row.row_number, person_id: row.person_id,
    status: 'INPUT_NOT_ELIGIBLE', reason: 'Missing BMI', results: null }))
  Object.assign(result, { status: 'NO_ELIGIBLE_RECORDS', processed_records: 0, skipped_records: 3 })
  result.summary.forEach(item => Object.assign(item, { estimated_count: 0, withheld_count: 0, mean_prediction: null, statistics: { n: 0, mean: null } }))
  assert.equal(cohortResponseError(result), null, 'This is a valid completed processing response, not a malformed fixture')
  assert.equal(complete(input, result), null)
})

test('all withheld cohort outcomes cannot become estimates even with numeric placeholders', () => {
  const input = source('batch'), result = cohort()
  result.records.forEach(row => row.results.forEach(item => Object.assign(item, { status: 'INSUFFICIENT_VALIDATED_ACCURACY', prediction: 999 })))
  result.summary.forEach(item => Object.assign(item, { estimated_count: 0, withheld_count: 3, mean_prediction: null, statistics: { n: 0, mean: null } }))
  assert.equal(cohortResponseError(result), null)
  assert.equal(complete(input, result), null)
})

test('a partial cohort and a different source file cannot satisfy the original ticket', () => {
  const input = source('batch'), ticket = workflow.createAnalysisTicket(input)
  for (const mutate of [r => { r.complete = false }, r => { r.has_more = true },
    r => { r.file_id = 'FILE-aabbccdd' }, r => r.records.pop(), r => { r.summary[0].estimated_count-- }]) {
    const result = cohort(); mutate(result)
    assert.equal(workflow.completeAnalysis(ticket, input, result, 7, completedAt), null)
  }
  const changed = clone(input); changed.batchIntake.file_id = 'FILE-aabbccdd'
  const result = cohort(); result.file_id = changed.batchIntake.file_id
  assert.equal(workflow.completeAnalysis(ticket, changed, result, 7, completedAt), null)
})

test('drilling into a cohort member cannot pass as a completed individual analysis', () => {
  const input = source('batch'), result = cohort(), ticket = workflow.createAnalysisTicket(input)
  const memberResult = single(result.records[0].input)
  assert.equal(workflow.completeAnalysis(ticket, input, memberResult, 7, completedAt), null)
  const receipt = complete(input, result), otherMode = source('individual')
  otherMode.draft = clone(result.records[0].input)
  assert.equal(workflow.isAnalysisCompletionCurrent(receipt, otherMode, memberResult), false)
})

test('old receipts become unavailable after invalidation or source replacement despite a shared model run', () => {
  for (const mode of ['individual', 'batch']) {
    const input = source(mode), result = mode === 'batch' ? cohort() : single(input.draft), receipt = complete(input, result)
    assert.ok(receipt)
    assert.equal(workflow.isAnalysisCompletionCurrent(receipt, input, null), false)
    const revised = clone(input); revised.inputRevision++
    assert.equal(workflow.isAnalysisCompletionCurrent(receipt, revised, result), false)
    const changed = clone(result)
    if (mode === 'batch') changed.file_id = 'FILE-aabbccdd'
    else changed.person_id = 'P-000999'
    assert.equal(changed.run_id, result.run_id, 'Training run IDs are intentionally shared between executions')
    assert.equal(workflow.isAnalysisCompletionCurrent(receipt, input, changed), false)
  }
})

test('receipt validation never mutates the imported source or model response', () => {
  const input = source('batch'), result = cohort(), before = clone({ input, result })
  const receipt = complete(input, result)
  workflow.isAnalysisCompletionCurrent(receipt, input, result)
  assert.deepEqual({ input, result }, before)
})

function createState() {
  const vue = require('vue'), cache = new Map(), exports = {}
  const code = ts.transpileModule(fs.readFileSync(path.join(root, 'app/composables/usePredictionState.ts'), 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS }, reportDiagnostics: true,
  })
  assert.equal(code.diagnostics.length, 0)
  vm.runInNewContext(code.outputText, {
    ...vue, exports, require: name => name === 'vue' ? vue : load(name),
    useState(key, init) { if (!cache.has(key)) cache.set(key, vue.ref(init())); return cache.get(key) },
  })
  return exports.usePredictionState
}

test('an experience intent is shared and consumed synchronously only once across mount and activation', () => {
  const useState = createState(), first = useState(), second = useState()
  assert.equal(first.takePlanExperience(), null)
  assert.equal(first.isPlanExperienceCurrent(0), false, 'No intent has been issued in a new session')
  assert.equal(first.isPlanExperienceCurrent(-1), false)
  const id = first.startPlanExperience()
  assert.equal(typeof id, 'number')
  assert.equal(second.isPlanExperienceCurrent(id), true)
  assert.equal(second.takePlanExperience().id, id)
  assert.equal(first.takePlanExperience(), null)
  assert.equal(first.isPlanExperienceCurrent(id), true, 'Consuming the pending intent does not cancel its in-flight operation')
})

test('cancelled or superseded experience IDs cannot complete later or revive through a page reload', () => {
  const useState = createState(), state = useState()
  const old = state.startPlanExperience()
  state.takePlanExperience()
  const next = state.startPlanExperience()
  assert.notEqual(next, old)
  assert.equal(state.isPlanExperienceCurrent(old), false)
  assert.equal(state.isPlanExperienceCurrent(next), true)
  state.cancelPlanExperience()
  assert.equal(state.takePlanExperience(), null)
  assert.equal(state.isPlanExperienceCurrent(next), false)
  const reloaded = createState()()
  assert.equal(reloaded.takePlanExperience(), null)
  assert.equal(reloaded.isPlanExperienceCurrent(next), false)
})

test('the shared state opens only after a matching real result and receipt, then closes on invalidation', () => {
  const state = createState()(), input = draft(), result = single(input)
  state.setIntake(input)
  assert.equal(state.inputReady.value, true)
  assert.equal(state.planReady.value, false)
  const ticket = state.captureAnalysis('individual')
  state.setResult(input, result)
  assert.equal(state.planReady.value, false, 'A result alone is not a completed workflow receipt')
  assert.ok(state.markAnalysisComplete(ticket, result))
  assert.equal(state.planReady.value, true)
  assert.equal(state.analysisMode.value, 'individual')
  state.invalidate()
  assert.equal(state.analysisCompletion.value, null)
  assert.equal(state.planReady.value, false)
  assert.equal(state.analysisMode.value, null)
  assert.equal(state.inputReady.value, true, 'Result invalidation must not erase a valid input needed for retry')
})

test('edited intake cannot reuse the previous risk draft until the changed data is transferred', () => {
  const state = createState()(), input = draft(), result = single(input)
  state.setIntake(input)
  const oldTicket = state.captureAnalysis('individual')
  state.setResult(input, result); state.markAnalysisComplete(oldTicket, result)
  assert.equal(state.planReady.value, true)
  state.markIntakeChanged('individual')
  assert.equal(state.intakeNeedsTransfer.value, true)
  assert.equal(state.inputReady.value, false)
  assert.equal(state.captureAnalysis('individual'), null)
  assert.equal(state.markAnalysisComplete(oldTicket, result), null)
  assert.equal(state.planReady.value, false)
  const changed = draft(); changed.person.pb = 7
  state.setIntake(changed)
  assert.equal(state.intakeNeedsTransfer.value, false)
  assert.equal(state.inputReady.value, true)
  assert.equal(state.markAnalysisComplete(oldTicket, single(changed)), null)
  assert.equal(state.planReady.value, false)
})

test('ordinary mode and draft notifications cannot clear the untransferred-intake barrier', () => {
  const state = createState()(), input = draft()
  state.setIntake(input)
  state.batchIntake.value = { file_id: 'FILE-1234abcd' }
  state.markIntakeChanged('batch')
  for (const mode of ['individual', 'batch', 'individual']) {
    state.markInputChanged(mode)
    assert.equal(state.intakeNeedsTransfer.value, true)
    assert.equal(state.inputReady.value, false)
    assert.equal(state.captureAnalysis(mode), null)
  }
  state.acceptInputSource('batch')
  assert.equal(state.intakeNeedsTransfer.value, false)
  assert.equal(state.inputReady.value, true)
  assert.ok(state.captureAnalysis('batch'))
  assert.equal(state.planReady.value, false, 'Explicitly committing input still does not fabricate model completion')
})

test('cohort drill-down retains batch ownership and cannot mint a single-person completion', () => {
  const state = createState()(), result = cohort()
  state.draft.value.measurements = draft().measurements
  state.batchIntake.value = { file_id: result.file_id }
  state.markInputChanged('batch')
  const ticket = state.captureAnalysis('batch')
  state.cohortResult.value = result
  assert.ok(state.markAnalysisComplete(ticket, result))
  assert.equal(state.planReady.value, true)
  const member = result.records[0], memberResult = single(member.input)
  state.setResult(member.input, memberResult)
  state.dashboard.value = { input: member.input, prediction: memberResult, charts: { target: 'sbp' } }
  assert.equal(state.captureAnalysis('individual'), null)
  assert.equal(state.markAnalysisComplete({ ...ticket, mode: 'individual' }, memberResult), null)
  assert.equal(state.analysisMode.value, 'batch')
  assert.equal(state.analysisCompletion.value.fileId, result.file_id)
  assert.equal(state.analysisCompletion.value.personId, undefined)
})

test('changing the active source file immediately hides old batch completion even before revision notification', () => {
  const state = createState()(), result = cohort()
  state.draft.value.measurements = draft().measurements
  state.batchIntake.value = { file_id: result.file_id }
  state.markInputChanged('batch')
  const ticket = state.captureAnalysis('batch')
  state.cohortResult.value = result; state.markAnalysisComplete(ticket, result)
  assert.equal(state.planReady.value, true)
  state.batchIntake.value = { file_id: 'FILE-aabbccdd' }
  assert.equal(state.planReady.value, false)
  assert.equal(state.markAnalysisComplete(ticket, result), null)
})
