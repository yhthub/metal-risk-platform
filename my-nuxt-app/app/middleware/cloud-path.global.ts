// The existing gateway serves direct visits to the static route directories
// with a final slash. Normalize before the page computes its active links.
export default defineNuxtRouteMiddleware(to => {
  if (String(useRuntimeConfig().public.cloudEdition) !== 'true') return
  if (to.path.length > 1 && to.path.endsWith('/') && !to.path.startsWith('//')) {
    const path = to.path.replace(/\/+$/, '') || '/'
    return navigateTo({path, query:to.query, hash:to.hash}, {replace:true})
  }
})
