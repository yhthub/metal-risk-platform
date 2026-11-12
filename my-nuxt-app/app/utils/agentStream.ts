export type AgentStreamPhase = 'preparing' | 'synthesizing' | 'validating'
export type AgentStreamCallbacks = {
  onStatus?: (phase: AgentStreamPhase) => void
  onDelta?: (text: string) => void
}
type ServerEvent = { event: string; data: string }

/** SSE framing only. UTF-8 decoding belongs to the byte reader below. */
export function createAgentEventParser(onEvent: (event: ServerEvent) => boolean | void) {
  let line = '', event = '', data: string[] = []
  let skipLF = false, first = true, stopped = false, frameLength = 0
  const acceptLine = () => {
    if (!line) {
      if (data.length) stopped = onEvent({ event: event || 'message', data: data.join('\n') }) === false
      event = ''; data = []; frameLength = 0
    } else if (!line.startsWith(':')) {
      const colon = line.indexOf(':')
      const field = colon < 0 ? line : line.slice(0, colon)
      let value = colon < 0 ? '' : line.slice(colon + 1)
      if (value.startsWith(' ')) value = value.slice(1)
      if (field === 'event') event = value
      else if (field === 'data') data.push(value)
    }
    line = ''
  }
  return {
    push(text: string) {
      if (first && text) { text = text.replace(/^\uFEFF/, ''); first = false }
      for (const char of text) {
        if (stopped) break
        if (skipLF) { skipLF = false; if (char === '\n') continue }
        if (char === '\r' || char === '\n') { acceptLine(); skipLF = char === '\r' }
        else {
          line += char
          if (++frameLength > 4 * 1024 * 1024) throw new Error('流式回答数据过大，请重新提问。')
        }
      }
    },
  }
}

const interrupted = () => Object.assign(new Error('回答已中断，请重新提问。'), { name: 'AbortError' })

/** A terminal result is required; a partial answer or clean EOF never counts as success. */
export async function readAgentStream(body: ReadableStream<Uint8Array>, callbacks: AgentStreamCallbacks = {}, signal?: AbortSignal): Promise<Record<string, any>> {
  const reader = body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let result: Record<string, any> | null = null
  let textLength = 0
  const parser = createAgentEventParser(({ event, data }) => {
    if (!['status', 'delta', 'result', 'error'].includes(event)) return
    let payload: any
    try { payload = JSON.parse(data) } catch { throw new Error('流式回答格式不完整，请重新提问。') }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('流式回答格式不正确，请重新提问。')
    if (event === 'error') throw new Error(typeof payload.message === 'string' && payload.message ? payload.message : '问答请求失败')
    if (event === 'result') { result = payload; return false }
    if (event === 'status') {
      if (['preparing', 'synthesizing', 'validating'].includes(payload.phase)) callbacks.onStatus?.(payload.phase)
    } else {
      if (typeof payload.text !== 'string') throw new Error('流式回答增量格式不正确，请重新提问。')
      textLength += payload.text.length
      if (textLength > 1024 * 1024) throw new Error('回答内容过长，请缩小问题范围后重新提问。')
      if (payload.text) callbacks.onDelta?.(payload.text)
    }
  })
  const abort = () => { void reader.cancel().catch(() => {}) }
  signal?.addEventListener('abort', abort, { once: true })
  try {
    if (signal?.aborted) throw interrupted()
    while (!result) {
      const { value, done } = await reader.read()
      if (signal?.aborted) throw interrupted()
      if (done) {
        parser.push(decoder.decode())
        break
      }
      parser.push(decoder.decode(value, { stream: true }))
    }
    if (!result) throw new Error('回答连接已结束，但尚未收到完整结果，请重新提问。')
    return result
  } finally {
    signal?.removeEventListener('abort', abort)
    // Also closes a heartbeat-only tail after the terminal result.
    void reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}
