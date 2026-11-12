/** A cancellable display minimum; it never delays or retries the transport itself. */
type PresentationTicket = { readonly startedAt: number }
type PresentationClock = {
  minimumMs?: number
  now?: () => number
  schedule?: (callback: () => void, delay: number) => unknown
  clear?: (handle: unknown) => void
}

export function createRiskPresentationCycle(options: PresentationClock = {}) {
  const minimumMs = options.minimumMs ?? 4000
  const now = options.now ?? (() => performance.now())
  const schedule = options.schedule ?? ((callback, delay) => setTimeout(callback, delay))
  const clear = options.clear ?? (handle => clearTimeout(handle as ReturnType<typeof setTimeout>))
  let current: PresentationTicket | null = null
  let timer: unknown = null
  let settle: ((valid: boolean) => void) | null = null

  function cancel() {
    current = null
    if (timer !== null) clear(timer)
    timer = null
    const release = settle
    settle = null
    release?.(false)
  }

  function start(): PresentationTicket {
    cancel()
    current = { startedAt: now() }
    return current
  }

  const elapsed = (ticket: PresentationTicket) => Math.max(0, now() - ticket.startedAt)
  const remaining = (ticket: PresentationTicket) => Math.max(0, minimumMs - elapsed(ticket))

  function finish(ticket: PresentationTicket): Promise<boolean> {
    if (ticket !== current) return Promise.resolve(false)
    const delay = remaining(ticket)
    if (!delay) return Promise.resolve(true)
    return new Promise(resolve => {
      settle = resolve
      timer = schedule(() => {
        timer = null
        settle = null
        resolve(ticket === current)
      }, delay)
    })
  }

  return { start, elapsed, remaining, finish, cancel }
}
