// The rehearsal API is mounted only by the loopback runner.
export default defineNuxtRouteMiddleware((to) => {
  if (to.path.endsWith('/'))return navigateTo({path:to.path.replace(/\/+$/,''),query:to.query,hash:to.hash},{replace:true})
  if (String(useRuntimeConfig().public.clinicalPreview) !== 'true') return navigateTo('/plan', { replace:true })
})
