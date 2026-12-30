// Add a single entry point without recompiling the released v6.3 bundles.
(() => {
  const root = document.querySelector('#__nuxt')
  if (!root) return
  const link = document.createElement('a')
  link.className = 'edition-switch'
  link.setAttribute('aria-label', '切换到优化版')
  link.title = '切换到优化版，当前页面的临时进度不会转移'
  link.referrerPolicy = 'no-referrer'
  link.innerHTML = '<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h17l-4-4M21 16H4l4 4"/></svg><span><span class="verb">切换</span>优化版</span>'
  function pointToPage() {
    const current = location.pathname.slice('/zhiwei/'.length).replace(/\/$/, '')
    const page = ['datainput','data-cleaning','risk','plan','causal','agent'].includes(current)
      ? current : current.startsWith('plan/') ? 'plan' : ''
    const mode = new URLSearchParams(location.search).get('mode')
    const query = ['datainput','risk'].includes(page) && (mode==='individual'||mode==='batch') ? '?mode='+mode : ''
    link.href = '/zhiwei/next/' + (page ? page + '/' : '') + query
  }
  link.addEventListener('click', pointToPage)
  link.addEventListener('pointerdown', pointToPage)
  function place() {
    const actions = root.querySelector('.system-nav .nav-right')
    const rail = root.querySelector('.sidebar')
    // A client-side return to the classic home has no query. Mark this entry
    // only, so refresh stays classic without changing the next visit to /zhiwei/.
    if (actions && location.pathname === '/zhiwei/' &&
        new URLSearchParams(location.search).get('edition') !== 'classic') {
      history.replaceState(history.state, '', '/zhiwei/?edition=classic' + location.hash)
    }
    const host = actions || rail
    if (!host || host === link.parentNode) return
    pointToPage()
    host.insertBefore(link, actions ? actions.querySelector('.btn-primary') : null)
  }
  // Only observe page changes. Do not watch charts or streaming answers.
  const observer = new MutationObserver(connect)
  let attached
  function connect() {
    const app = root.querySelector('.application-root')
    if (app && app !== attached) {
      observer.disconnect()
      observer.observe(app, {childList:true})
      attached = app
    }
    place()
  }
  observer.observe(root, {childList:true, subtree:true})
  connect()
})()
