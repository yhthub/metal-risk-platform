/** Plan entry timing with real Vue refs/lifecycle bindings and a virtual clock. */
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const vue = require('vue')
const root = path.resolve(__dirname, '..')
const pnpm = path.join(root, 'node_modules/.pnpm')
const dependency = (prefix, name) => require(path.join(pnpm, fs.readdirSync(pnpm).find(item => item.startsWith(prefix)), 'node_modules', name))
const ts = dependency('typescript@', 'typescript')
const compiler = dependency('@vue+compiler-sfc@', '@vue/compiler-sfc')
const source = fs.readFileSync(path.join(root, 'app/composables/usePlanPreparation.ts'), 'utf8')
const code = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText
const receipt = (sequence = 1) => ({ sequence, mode: 'batch', inputRevision: sequence, completedAt: `2026-11-12T00:00:0${sequence}Z`, inputFingerprint: 'fixture', fileId: 'FILE-aabbccdd', estimatedCount: 12, participantCount: 1 })

function setup(t, options = {}) {
  const scope = vue.effectScope()
  const memory = options.memory || new Map()
  const timers = new Map()
  const lifecycle = { mounted: [], activated: [], deactivated: [], beforeUnmount: [] }
  let time = 0, nextTimer = 0
  const hooks = {}
  for (const name of Object.keys(lifecycle)) hooks['on' + name[0].toUpperCase() + name.slice(1)] = callback => lifecycle[name].push(callback)
  const context = vm.createContext({
    exports: {}, require: name => { assert.equal(name, 'vue'); return { ...vue, ...hooks } },
    useState: (key, make) => { if (!memory.has(key)) memory.set(key, vue.ref(make())); return memory.get(key) },
    setTimeout: (callback, delay) => { const id = ++nextTimer; timers.set(id, { callback, at: time + delay }); return id },
    clearTimeout: id => timers.delete(id),
  })
  vm.runInContext(code, context)
  const input = { planReady: vue.ref(options.ready ?? true), analysisCompletion: vue.ref(options.receipt === undefined ? receipt() : options.receipt), isPlanRoute: vue.ref(options.route ?? true) }
  const state = scope.run(() => context.exports.usePlanPreparation(input))
  const trigger = name => lifecycle[name].forEach(callback => callback())
  t.after(() => { trigger('beforeUnmount'); scope.stop() })
  return { ...input, ...state, memory, trigger, timers,
    advance: ms => { time += ms; for (const [id, timer] of [...timers]) if (timer.at <= time) { timers.delete(id); timer.callback() } },
  }
}

test('visitors without a current analysis see guidance immediately and create no timers', t => {
  const state = setup(t, { ready: false, receipt: null })
  assert.equal(state.preparing.value, false)
  state.trigger('mounted'); state.trigger('activated')
  assert.equal(state.timers.size, 0)
  state.advance(5000)
  assert.equal(state.preparing.value, false)
  assert.equal(state.memory.get('plan:prepared-analysis').value, null)
})

test('the initial render is gated before mount and double activation starts one four-second cycle', t => {
  const state = setup(t)
  assert.equal(state.preparing.value, true, 'No old result can render before mounted/activated')
  assert.equal(state.timers.size, 0, 'Server/setup rendering schedules no timers')
  state.trigger('mounted'); state.trigger('activated')
  assert.equal(state.timers.size, 3)
  assert.equal(state.stage.value, 0)
  state.advance(1199); assert.equal(state.stage.value, 0)
  state.advance(1); assert.equal(state.stage.value, 1)
  state.advance(1400); assert.equal(state.stage.value, 2)
  state.advance(1399); assert.equal(state.preparing.value, true)
  state.advance(1); assert.equal(state.preparing.value, false)
  assert.equal(state.timers.size, 0)
})

test('the same shown receipt survives KeepAlive, report return and remount without another wait', t => {
  const state = setup(t)
  state.trigger('mounted'); state.advance(4000)
  state.trigger('activated')
  state.isPlanRoute.value = false; state.trigger('deactivated')
  state.isPlanRoute.value = true; state.trigger('activated')
  assert.equal(state.preparing.value, false)
  assert.equal(state.timers.size, 0)
  const remounted = setup(t, { memory: state.memory })
  assert.equal(remounted.preparing.value, false)
  remounted.trigger('mounted'); remounted.trigger('activated')
  assert.equal(remounted.timers.size, 0)
})

test('a new receipt immediately gates the old content and gets its own full cycle', t => {
  const state = setup(t)
  state.trigger('mounted'); state.advance(4000)
  state.analysisCompletion.value = receipt(2)
  assert.equal(state.preparing.value, true)
  assert.equal(state.stage.value, 0)
  state.advance(3999); assert.equal(state.preparing.value, true)
  state.advance(1); assert.equal(state.preparing.value, false)
  assert.match(state.memory.get('plan:prepared-analysis').value, /^\[2,/)
})

test('leaving an unfinished entry cancels every timer and returning restarts from zero', t => {
  const state = setup(t)
  state.trigger('mounted'); state.advance(1500)
  const staleCallbacks = [...state.timers.values()].map(timer => timer.callback)
  state.isPlanRoute.value = false; state.trigger('deactivated')
  assert.equal(state.timers.size, 0)
  assert.equal(state.stage.value, 0)
  staleCallbacks.forEach(callback => callback())
  assert.equal(state.memory.get('plan:prepared-analysis').value, null)
  state.advance(5000)
  state.isPlanRoute.value = true; state.trigger('activated')
  assert.equal(state.preparing.value, true)
  assert.equal(state.stage.value, 0)
  state.advance(3999); assert.equal(state.preparing.value, true)
  state.advance(1); assert.equal(state.preparing.value, false)
})

test('input invalidation or replacement cannot let an old callback publish a prepared receipt', t => {
  const state = setup(t)
  state.trigger('mounted'); state.advance(1200)
  const staleCallbacks = [...state.timers.values()].map(timer => timer.callback)
  state.planReady.value = false; state.analysisCompletion.value = null
  assert.equal(state.preparing.value, false)
  assert.equal(state.timers.size, 0)
  staleCallbacks.forEach(callback => callback())
  assert.equal(state.memory.get('plan:prepared-analysis').value, null)
  state.analysisCompletion.value = receipt(2); state.planReady.value = true
  assert.equal(state.preparing.value, true)
  state.advance(1200)
  state.analysisCompletion.value = receipt(3)
  assert.equal(state.stage.value, 0)
  staleCallbacks.forEach(callback => callback())
  state.advance(3999); assert.equal(state.preparing.value, true)
  state.advance(1); assert.equal(state.preparing.value, false)
  assert.match(state.memory.get('plan:prepared-analysis').value, /^\[3,/)
})

test('a receipt generated elsewhere while the page is cached starts only after re-entry', t => {
  const state = setup(t, { ready: false, receipt: null })
  state.trigger('mounted'); state.trigger('deactivated')
  state.analysisCompletion.value = receipt(); state.planReady.value = true
  assert.equal(state.preparing.value, true)
  assert.equal(state.timers.size, 0)
  state.advance(5000); assert.equal(state.preparing.value, true)
  state.trigger('activated'); assert.equal(state.timers.size, 3)
  state.trigger('beforeUnmount'); assert.equal(state.timers.size, 0)
  state.advance(5000); assert.equal(state.memory.get('plan:prepared-analysis').value, null)
})

test('the page keeps navigation visible but places analysis and library content behind the loading branch', () => {
  const filename = path.join(root, 'app/pages/plan/index.vue')
  const page = fs.readFileSync(filename, 'utf8')
  const parsed = compiler.parse(page, { filename })
  assert.deepEqual(parsed.errors, [])
  const script = compiler.compileScript(parsed.descriptor, { id: 'plan-preparation' })
  const template = compiler.compileTemplate({ source: parsed.descriptor.template.content, filename, id: 'plan-preparation', compilerOptions: { bindingMetadata: script.bindings } })
  assert.deepEqual(template.errors, [])
  assert.deepEqual(compiler.compileStyle({ source: parsed.descriptor.styles[0].content, filename, id: 'plan-preparation', scoped: true }).errors, [])
  assert.match(page, /<PlanPreparationLoading v-if="preparing" :mode="analysisMode \|\| 'individual'" :stage="preparationStage" \/>\s*<div v-else data-plan-content class="plan-content">\s*<ClinicalDraft v-if="clinical && planReady"\s*\/>\s*<PlanAnalysisContext v-else-if="planReady"/)
  assert(page.indexOf('class="plan-heading"') < page.indexOf('<PlanPreparationLoading'))
  assert(page.indexOf('data-plan-content') < page.indexOf('id="plan-case-library"'))
  const routeCheck = page.match(/isPlanRoute: computed\(\(\) => (route\.path[^\n]+?)\) }\)/)[1]
  for (const route of ['/plan', '/plan/']) assert.equal(vm.runInNewContext(routeCheck, { route: { path: route } }), true)
  assert.equal(vm.runInNewContext(routeCheck, { route: { path: '/plan/specplan' } }), false)
  assert(!/localStorage|sessionStorage|api\./.test(source), 'The presentation neither persists health context nor calls a model')
})
