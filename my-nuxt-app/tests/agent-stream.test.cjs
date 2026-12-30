/** Byte framing, single-request transport and cached-page lifecycle. No network/model calls. */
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
const compile = source => ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
function evaluate(source, context = {}) {
  const exports = {}
  vm.runInNewContext(compile(source), { exports, TextDecoder, AbortController, URL, ...context })
  return exports
}
const stream = evaluate(fs.readFileSync(path.join(root, 'app/utils/agentStream.ts'), 'utf8'))
const encoder = new TextEncoder()
const frame = (event, data) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
const flush = async () => { for (let i = 0; i < 12; i++) await Promise.resolve() }
function deferred() { let resolve; const promise = new Promise(done => { resolve = done }); return { promise, resolve } }
function controlledBody() {
  let controller, cancelled = 0
  const body = new ReadableStream({ start(value) { controller = value }, cancel() { cancelled++ } })
  return { body, send: text => controller.enqueue(encoder.encode(text)), close: () => controller.close(), fail: error => controller.error(error), get cancelled() { return cancelled } }
}
function encodedBody(text, step = 7) {
  const bytes = encoder.encode(text)
  return new ReadableStream({ start(controller) { for (let i = 0; i < bytes.length; i += step) controller.enqueue(bytes.slice(i, i + step)); controller.close() } })
}

test('UTF-8, BOM, comments, CRLF across chunks and multiline data survive single-byte delivery', async () => {
  const deltas = [], phases = []
  const body = '\uFEFF: heartbeat\r\n\r\nevent: status\r\ndata: {"phase":"preparing"}\r\n\r\n'
    + 'event: delta\r\ndata: {"text":\r\ndata: "铅暴露🧪 [E1]"}\r\n\r\n'
    + ': ping\r\r' + frame('result', { answer: '最终回答' }).replaceAll('\n', '\r')
  const result = await stream.readAgentStream(encodedBody(body, 1), { onDelta: text => deltas.push(text), onStatus: phase => phases.push(phase) })
  assert.deepEqual(deltas, ['铅暴露🧪 [E1]'])
  assert.deepEqual(phases, ['preparing'])
  assert.equal(result.answer, '最终回答')
})

test('real deltas are delivered while the response promise is still awaiting its final result', async () => {
  const channel = controlledBody(), deltas = []
  let completed = false
  const pending = stream.readAgentStream(channel.body, { onDelta: text => deltas.push(text) }).then(value => { completed = true; return value })
  channel.send(frame('delta', { text: '第一段' })); await flush()
  assert.deepEqual(deltas, ['第一段'])
  assert.equal(completed, false)
  channel.send(frame('delta', { text: '第二段' })); await flush()
  assert.deepEqual(deltas, ['第一段', '第二段'])
  channel.send(frame('result', { answer: '修订后的完整回答' }))
  assert.equal((await pending).answer, '修订后的完整回答')
  assert.equal(channel.cancelled, 1, 'A terminal result closes the transport without awaiting EOF')
})

test('a result without any delta succeeds, but EOF without a framed result never does', async () => {
  assert.equal((await stream.readAgentStream(encodedBody(frame('result', { answer: '已有完整回答' })))).answer, '已有完整回答')
  for (const text of [': ping\n\n', frame('delta', { text: '未完成' }), 'event: result\ndata: {"answer":"无事件终止符"}']) {
    await assert.rejects(stream.readAgentStream(encodedBody(text)), /尚未收到完整结果/)
  }
})

test('error frames, malformed events and truncated UTF-8 cannot be accepted as a final answer', async () => {
  for (const text of [frame('error', { message: '上游生成失败' }), 'event: delta\ndata: {bad}\n\n', frame('delta', { text: 42 })]) {
    await assert.rejects(stream.readAgentStream(encodedBody(text)), /失败|格式/)
  }
  const body = new ReadableStream({ start(c) { c.enqueue(new Uint8Array([0xe4, 0xb8])); c.close() } })
  await assert.rejects(stream.readAgentStream(body))
})

test('an abort cancels a waiting reader immediately rather than waiting for more bytes', async () => {
  const channel = controlledBody(), controller = new AbortController()
  const pending = stream.readAgentStream(channel.body, {}, controller.signal)
  controller.abort()
  await assert.rejects(pending, error => error.name === 'AbortError')
  assert.equal(channel.cancelled, 1)
})

function loadApi(fetcher) {
  const timers = new Map(), calls = []
  let timerId = 0
  const exports = evaluate(fs.readFileSync(path.join(root, 'app/composables/useApi.ts'), 'utf8'), {
    require: name => { assert.equal(name, '~/utils/agentStream'); return stream },
    useRuntimeConfig: () => ({ public: { apiBase: '/zhiwei/' } }),
    fetch: (url, options) => { calls.push({ url, options }); return fetcher(url, options) },
    setTimeout: (callback, delay) => { const id = ++timerId; timers.set(id, { callback, delay }); return id },
    clearTimeout: id => timers.delete(id),
  })
  return { api: exports.useApi(), secondApi: exports.useApi(), calls, timers }
}
const responseFor = body => new Response(body, { headers: { 'Content-Type': 'text/event-stream; charset=utf-8' } })

test('stream POST carries the current memory key and bounded history, then clears deadline without replay', async () => {
  const state = loadApi(async () => responseFor(encodedBody(frame('result', { answer: 'ok' }))))
  state.secondApi.setApiKey(' test-key ')
  const result = await state.api.agentChatStream('当前问题', { model: 'test-model', history: Array.from({ length: 20 }, () => ({ role: 'user', content: 'x'.repeat(9000) })) })
  assert.equal(result.success, true)
  assert.equal(state.calls.length, 1)
  const { url, options } = state.calls[0]
  assert.equal(url, '/zhiwei/api/agent/chat/stream')
  assert.equal(options.method, 'POST')
  assert.equal(options.headers.Authorization, 'Bearer test-key')
  assert.equal(options.headers.Accept, 'text/event-stream')
  assert.equal(options.credentials, 'same-origin')
  const payload = JSON.parse(options.body)
  assert.equal(payload.history.length, 12)
  assert(payload.history.every(item => item.content.length === 8000))
  assert.equal(payload.message, '当前问题')
  assert.equal(state.timers.size, 0)
  state.api.setApiKey('')
  await state.secondApi.agentChatStream('next')
  assert.equal(state.calls[1].options.headers.Authorization, undefined)
})

test('stream 401 notifies shared access listeners once and never resends the request', async () => {
  const state = loadApi(async () => new Response(JSON.stringify({ detail: 'denied' }), { status: 401 }))
  let notices = 0
  state.secondApi.onAccessRequired(() => { notices++ })
  const result = await state.api.agentChatStream('问题')
  assert.equal(result.success, false)
  assert.equal(result.statusCode, 401)
  assert.match(result.error, /401/)
  assert.equal(notices, 1)
  assert.equal(state.calls.length, 1)
  assert.equal(state.timers.size, 0)
})

test('the 420-second deadline terminates a stalled partial stream and does not become a user cancellation', async () => {
  const channel = controlledBody(), deltas = []
  const state = loadApi(async () => responseFor(channel.body))
  const pending = state.api.agentChatStream('问题', { onDelta: text => deltas.push(text) })
  await flush(); channel.send(frame('delta', { text: '部分内容' })); await flush()
  const deadline = [...state.timers.values()][0]
  assert.equal(deadline.delay, 420000)
  deadline.callback()
  const result = await pending
  assert.equal(result.success, false)
  assert.equal(result.cancelled, false)
  assert.match(result.error, /超时/)
  assert.deepEqual(deltas, ['部分内容'])
  assert.equal(state.calls.length, 1)
  assert.equal(state.timers.size, 0)
  assert.equal(channel.cancelled, 1)
})

test('external abort, proxy HTML and abrupt transport failure do not fall back or retry', async () => {
  const stopped = new AbortController(); stopped.abort()
  const before = loadApi(async () => { throw new Error('must not fetch') })
  assert.equal((await before.api.agentChatStream('问题', { signal: stopped.signal })).cancelled, true)
  assert.equal(before.calls.length, 0)
  const html = loadApi(async () => new Response('<html>proxy</html>', { headers: { 'Content-Type': 'text/html' } }))
  assert.equal((await html.api.agentChatStream('问题')).success, false)
  assert.equal(html.calls.length, 1)
  const channel = controlledBody()
  const failed = loadApi(async () => responseFor(channel.body))
  const pending = failed.api.agentChatStream('问题')
  await flush(); channel.send(frame('delta', { text: 'partial' })); await flush(); channel.fail(new Error('network lost'))
  assert.equal((await pending).success, false)
  assert.equal(failed.calls.length, 1)
})

const presentation = evaluate(fs.readFileSync(path.join(root, 'app/utils/ragPresentation.ts'), 'utf8'))
const product = evaluate(fs.readFileSync(path.join(root, 'app/utils/product.ts'), 'utf8'))
const agentFile = path.join(root, 'app/pages/agent/index.vue')
const agentSource = fs.readFileSync(agentFile, 'utf8')
const agentScript = compiler.parse(agentSource).descriptor.scriptSetup.content
const presentationCycle = evaluate(fs.readFileSync(path.join(root, 'app/utils/riskPresentation.ts'), 'utf8'))
function fakeClock() {
  let time = 0, sequence = 0
  const timers = new Map()
  return {
    now: () => time,
    schedule: (callback, delay) => { const id = ++sequence; timers.set(id, { at: time + delay, callback }); return id },
    clear: id => timers.delete(id),
    advance: ms => { time += ms; for (const [id, timer] of [...timers]) if (timer.at <= time) { timers.delete(id); timer.callback() } },
    pending: () => timers.size,
  }
}
function loadPage(minimumMs = 0, clinicalPreview = false, cloudEdition = false, query = {}) {
  const route = vue.reactive({ query })
  const requests = [], hooks = {}, probes = []
  const clock = fakeClock()
  const component = evaluate(agentScript + '\nexport { refreshStatus, sendMessage, sendQuickPrompt, chatHistory, userInput, isGenerating, canSend, referenceCards, citationIds, retryQuestion, messageListRef, showDesk, wantsLibrary };', {
    useHead() {}, useRoute: () => route, watch: vue.watch,
    useRuntimeConfig: () => ({ public: { publicDemo: true, clinicalPreview, cloudEdition } }),
    useApi: () => ({
      getAgentStatus: async () => { probes.push('status'); return { success: true, data: { can_chat: true, model: { ready: true }, corpus: { ready: true } } } },
      getModels: async () => { probes.push('models'); return { success: true, data: { default: 'test', models: [{ name: 'test', ready: true }] } } },
      agentChatStream: (question, options) => { const response = deferred(); requests.push({ question, options, ...response }); return response.promise },
    }),
    require: name => {
      if (name === 'vue') return { ...vue, onMounted: callback => { hooks.mount = callback }, onDeactivated: callback => { hooks.deactivate = callback }, onBeforeUnmount: callback => { hooks.unmount = callback } }
      if (name === 'element-plus') return { ElMessage: { warning() {} } }
      if (name === '@element-plus/icons-vue') return {}
      if (name === '~/utils/ragPresentation') return presentation
      if (name === '~/utils/product') return product
      if (name === '~/utils/riskPresentation') return { createRiskPresentationCycle: options => {
        assert.equal(options.minimumMs, 10000, 'The actual page selects the requested 10-second display minimum')
        return presentationCycle.createRiskPresentationCycle({ minimumMs, ...clock })
      } }
      if (name.endsWith('.svg?no-inline')) return { default: name }
      throw new Error('Unexpected import ' + name)
    },
  })
  return { component, requests, probes, hooks, clock, route }
}

test('clinical reader never probes a service or dispatches even a built-in chat question', async () => {
  for (const enabled of [true, 'true']) {
    const { component, requests, probes, hooks } = loadPage(0, enabled)
    hooks.mount()
    await component.refreshStatus()
    await component.sendQuickPrompt('铅暴露与高血压')
    assert.equal(component.canSend.value, false)
    assert.deepEqual(probes, [])
    assert.deepEqual(requests, [])
    assert.equal(component.chatHistory.value.length, 0)
  }
  const online = loadPage(0, 'false')
  online.hooks.mount()
  await flush()
  assert.deepEqual(online.probes, ['status', 'models'])
})
const finalResponse = { success: true, data: { answer: '正式回答 [E1]', status: 'answered', evidence_cards: [{ chunk_id: 'one', citation_id: 'E1', is_cited: true, text: '证据' }], timings: { total_ms: 20 } } }
const preparedResponse = { success: true, data: { ...finalResponse.data, answer_mode: 'prepared_answer' } }

test('cloud reader and topic links stay local until the visitor chooses online chat', async () => {
  for (const query of [{ view: 'library' }, { topic: 'kidney-study' }]) {
    const { component, route, probes, requests, hooks } = loadPage(0, true, true, query)
    hooks.mount()
    await flush()
    assert.equal(component.showDesk.value, true)
    assert.equal(component.wantsLibrary.value, true)
    assert.deepEqual(probes, [])
    route.query = {}
    await flush()
    assert.deepEqual(probes, ['status', 'models'])
    assert.equal(requests.length, 0)
    component.userInput.value = '另一个问题'
    const pending = component.sendMessage()
    assert.equal(component.showDesk.value, false)
    assert.equal(requests.length, 1)
    assert.equal(requests[0].options.history.length, 0)
    requests[0].resolve(finalResponse)
    await pending
    route.query = { view: 'library' }
    assert.equal(component.showDesk.value, true)
    route.query = {}
    assert.equal(component.showDesk.value, false)
    assert.equal(component.chatHistory.value.length, 2)
  }
})

test('an early prepared result stays private through 9.999 seconds and publishes at 10 seconds', async () => {
  const { component, requests, clock } = loadPage(10000)
  const pending = component.sendQuickPrompt('铅暴露与高血压')
  assert.equal(requests.length, 1, 'Request starts immediately, without a display timer')
  assert.equal(clock.pending(), 0)
  clock.advance(100); requests[0].resolve(preparedResponse); await flush()
  const answer = component.chatHistory.value.at(-1)
  assert.equal(clock.pending(), 1)
  clock.advance(9899); await flush()
  assert.equal(answer.loading, true)
  assert.equal(component.isGenerating.value, true)
  assert.equal(component.canSend.value, false)
  assert.equal(answer.content, '')
  assert.equal(answer.partialContent, '')
  assert.equal(answer.evidenceCards.length, 0)
  assert.equal(component.citationIds(answer).length, 0)
  clock.advance(1); await pending
  assert.equal(answer.loading, false)
  assert.equal(answer.content, preparedResponse.data.answer)
  assert.equal(answer.evidenceCards.length, 1)
  assert.equal(answer.timings.total_ms, 20, 'Presentation time never becomes provider elapsed time')
  assert.equal(clock.pending(), 0)
  assert.match(agentSource, /<RagPending v-if="msg.loading && !msg.partialContent"/)
  assert.doesNotMatch(agentSource, /正在打开回答/)
})

test('a prepared response taking over 10 seconds incurs no additional wait', async () => {
  const { component, requests, clock } = loadPage(10000)
  const pending = component.sendQuickPrompt('镉暴露与肾损伤')
  clock.advance(12000); requests[0].resolve(preparedResponse); await pending
  assert.equal(component.chatHistory.value.at(-1).loading, false)
  assert.equal(clock.pending(), 0)
  assert.equal(clock.now(), 12000)
})

test('leaving during the prepared wait cancels its timer and cannot publish over a new turn', async () => {
  for (const hook of ['deactivate', 'unmount']) {
    const { component, requests, hooks, clock } = loadPage(10000)
    const first = component.sendQuickPrompt('铅暴露与高血压')
    requests[0].resolve(preparedResponse); await flush(); clock.advance(1000)
    assert.equal(clock.pending(), 1)
    hooks[hook](); await first
    assert.equal(clock.pending(), 0)
    const interrupted = component.chatHistory.value.at(-1)
    assert.equal(interrupted.content, '')
    assert.equal(interrupted.evidenceCards.length, 0)
    assert(interrupted.error)
    assert.equal(requests[0].options.signal.aborted, true)
    const second = component.sendQuickPrompt('镉暴露与肾损伤')
    requests[1].resolve(preparedResponse); await flush()
    clock.advance(9000); await flush()
    assert.equal(component.chatHistory.value.at(-1).loading, true)
    assert.equal(component.chatHistory.value.at(-1).content, '')
    clock.advance(1000); await second
    assert.equal(component.chatHistory.value.at(-1).content, preparedResponse.data.answer)
    assert.equal(interrupted.content, '')
    assert.equal(clock.pending(), 0)
  }
})

test('prepared transport failures and empty prepared answers are immediate, with no display wait', async () => {
  for (const response of [{ success: false, error: 'network failed' }, { success: true, data: { answer: '', answer_mode: 'prepared_answer', status: 'insufficient_evidence' } }]) {
    const { component, requests, clock } = loadPage(10000)
    const pending = component.sendQuickPrompt('铅暴露与高血压')
    requests[0].resolve(response); await pending
    const answer = component.chatHistory.value.at(-1)
    assert(answer.error)
    assert.equal(answer.loading, false)
    assert.equal(answer.content, '')
    assert.equal(clock.pending(), 0)
    assert.equal(clock.now(), 0)
  }
})

test('a fixed question falling back to real streaming and later follow-ups never receive the display wait', async () => {
  const { component, requests, clock } = loadPage(10000)
  const first = component.sendQuickPrompt('铅暴露与高血压')
  requests[0].options.onStatus('synthesizing'); requests[0].options.onDelta('实时内容')
  assert.equal(component.chatHistory.value.at(-1).partialContent, '实时内容')
  requests[0].resolve(finalResponse); await first
  assert.equal(clock.pending(), 0)
  assert.equal(clock.now(), 0)
  await component.refreshStatus(); component.userInput.value = '铅暴露与高血压'
  const followup = component.sendMessage()
  assert.equal(requests[1].options.history.length, 2)
  requests[1].options.onDelta('追问实时内容')
  assert.equal(component.chatHistory.value.at(-1).partialContent, '追问实时内容')
  requests[1].resolve(finalResponse); await followup
  assert.equal(clock.pending(), 0)
  assert.equal(clock.now(), 0)
})

test('fixed quick cards send directly while disconnected, with existing preparation animation and without prepared badge', async () => {
  for (const question of ['铅暴露与高血压', '镉暴露与肾损伤', '砷与镉复合暴露']) {
    const { component, requests } = loadPage()
    const pending = component.sendQuickPrompt(question)
    assert.equal(requests.length, 1)
    assert.equal(requests[0].question, question)
    assert.equal(requests[0].options.history.length, 0)
    assert.equal(component.chatHistory.value.at(-1).preparedRequested, true)
    requests[0].resolve({ success: true, data: { ...finalResponse.data, answer_mode: 'prepared_answer', model: { called: false }, retrieval: { performed: false }, prepared_answer: { updated_at: '2026-11-12' }, evidence_cards: [{ chunk_id: 'fixed', citation_id: 'E1', is_cited: true, content_type: 'editorial_summary', summary: '资料整理要点' }] } })
    await pending
    const answer = component.chatHistory.value.at(-1)
    assert.equal(answer.answerMode, 'prepared_answer')
    assert.equal(component.referenceCards(answer)[0].summary, '资料整理要点')
    assert.equal(answer.loading, false)
  }
  assert.match(agentSource, /@click="sendQuickPrompt\(prompt.question\)"/)
  assert.match(agentSource, /资料要点/)
  assert.equal(/精选问答 · 预先整理|preparedDate|data-prepared-answer-label/.test(agentSource), false)
})

test('only an exact first-turn fixed question bypasses readiness; follow-ups carry the original answer', async () => {
  const { component, requests } = loadPage()
  for (const question of ['普通问题', '铅暴露与高血压？', '铅暴露 与高血压']) {
    component.userInput.value = question
    assert.equal(component.canSend.value, false)
    await component.sendMessage()
  }
  assert.equal(requests.length, 0)
  component.userInput.value = ' 铅暴露与高血压\n'
  assert.equal(component.canSend.value, true)
  const first = component.sendMessage()
  requests[0].resolve({ success: true, data: { ...finalResponse.data, answer_mode: 'prepared_answer' } }); await first
  component.userInput.value = '铅暴露与高血压'
  assert.equal(component.canSend.value, false, 'A successful earlier turn prevents the disconnected shortcut')
  await component.sendMessage(); assert.equal(requests.length, 1)
  await component.refreshStatus()
  const followup = component.sendMessage()
  assert.equal(requests[1].options.history.length, 2)
  assert.equal(requests[1].options.history[1].content, '正式回答 [E1]')
  assert.equal(component.chatHistory.value.at(-1).preparedRequested, false)
  requests[1].resolve(finalResponse); await followup
})

test('prepared completion positions the current answer opening while normal streams retain bottom following', async () => {
  const { component, requests } = loadPage(), scrolls = [], selectors = []
  component.messageListRef.value = {
    scrollTop: 800, scrollHeight: 1400, clientHeight: 500,
    getBoundingClientRect: () => ({ top: 160 }),
    querySelector: selector => { selectors.push(selector); return { getBoundingClientRect: () => ({ top: -420 }) } },
    scrollTo: options => scrolls.push(options),
  }
  const first = component.sendQuickPrompt('铅暴露与高血压')
  await flush()
  requests[0].resolve({ success: true, data: { ...finalResponse.data, answer_mode: 'prepared_answer' } }); await first
  assert.equal(selectors.at(-1), `[data-message-id="${component.chatHistory.value.at(-1).id}"]`)
  assert.equal(scrolls.at(-1).top, 208)
  assert.equal(scrolls.at(-1).behavior, 'auto')
  await component.refreshStatus(); component.userInput.value = '后续问题'
  const next = component.sendMessage(); requests[1].options.onDelta('当前片段')
  requests[1].resolve(finalResponse); await next; await flush()
  assert.equal(scrolls.at(-1).top, 1400)
  assert.equal(scrolls.at(-1).behavior, 'smooth')
  assert.equal(selectors.length, 1, 'Only the prepared answer uses opening positioning')
})

test('partial text remains nonfinal and unreferenced; final result replaces it and alone enters history', async () => {
  const { component, requests } = loadPage()
  await component.refreshStatus()
  component.userInput.value = '问题一'
  const pending = component.sendMessage()
  requests[0].options.onDelta('**尚未完成 [E1]\n<img src=x onerror=alert(1)>')
  requests[0].options.onStatus('validating')
  const msg = component.chatHistory.value.at(-1)
  assert.equal(msg.loading, true)
  assert.equal(component.isGenerating.value, true)
  assert.equal(msg.content, '')
  assert.match(msg.partialContent, /尚未完成/)
  assert.equal(msg.streamPhase, 'validating')
  assert.equal(component.citationIds(msg).length, 0)
  assert.match(agentSource, /data-streaming-answer[^>]*><RagAnswer :content="msg\.partialContent \|\| ''" :citation-ids="\[\]"/)
  assert.equal(/v-html/.test(agentSource), false)
  requests[0].resolve(finalResponse); await pending
  assert.equal(msg.content, '正式回答 [E1]')
  assert.equal(msg.partialContent, '')
  assert.equal(msg.loading, false)
  assert.deepEqual(Array.from(component.citationIds(msg)), ['E1'])
  component.userInput.value = '问题二'
  const next = component.sendMessage()
  assert.equal(requests[1].options.history[1].content, '正式回答 [E1]')
  assert.equal(requests[1].options.history.some(item => item.content.includes('尚未完成')), false)
  requests[1].resolve(finalResponse); await next
})

test('failed partial responses are cleared, excluded from history and retain the original question for retry', async () => {
  const { component, requests } = loadPage()
  await component.refreshStatus()
  component.userInput.value = '保留的问题'
  const pending = component.sendMessage()
  requests[0].options.onDelta('无效部分')
  requests[0].resolve({ success: false, error: '回答连接已结束，但尚未收到完整结果' }); await pending
  const failed = component.chatHistory.value.at(-1)
  assert.equal(failed.content, '')
  assert.equal(failed.partialContent, '')
  assert(failed.error)
  component.retryQuestion(failed)
  assert.equal(component.userInput.value, '保留的问题')
  const retry = component.sendMessage()
  assert.equal(requests[1].options.history.length, 0)
  requests[1].resolve(finalResponse); await retry
})

test('KeepAlive departure and unmount abort partial generation; late callbacks cannot mutate a newer turn', async () => {
  for (const hook of ['deactivate', 'unmount']) {
    const { component, requests, hooks } = loadPage()
    await component.refreshStatus()
    component.userInput.value = '旧问题'; const first = component.sendMessage()
    requests[0].options.onDelta('旧片段'); hooks[hook]()
    assert.equal(requests[0].options.signal.aborted, true)
    assert.equal(component.isGenerating.value, false)
    assert.equal(component.chatHistory.value[1].partialContent, '')
    assert(component.chatHistory.value[1].error)
    component.userInput.value = '新问题'; const second = component.sendMessage()
    requests[1].options.onDelta('新片段')
    requests[0].options.onDelta('迟到片段'); requests[0].resolve(finalResponse); await first
    assert.equal(component.isGenerating.value, true)
    assert.equal(component.chatHistory.value[3].partialContent, '新片段')
    assert.equal(component.chatHistory.value[1].content, '')
    requests[1].resolve(finalResponse); await second
    assert.equal(component.isGenerating.value, false)
  }
})
