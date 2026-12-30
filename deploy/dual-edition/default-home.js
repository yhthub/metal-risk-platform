// Run before the classic app starts. Do not intercept business pages or persist a preference.
(() => {
  const home = '/zhiwei/'
  if (location.pathname !== home && location.pathname !== home + 'index.html') return
  const anchor = ['#experience-guide', '#capabilities', '#experience-note'].includes(location.hash) ? location.hash : ''
  if (new URLSearchParams(location.search).get('edition') === 'classic') {
    if (location.pathname !== home) history.replaceState(history.state, '', home + '?edition=classic' + anchor)
    return
  }
  location.replace(home + 'next/' + anchor)
})()
