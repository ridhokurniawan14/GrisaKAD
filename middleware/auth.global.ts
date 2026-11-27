const PUBLIC = ['/masuk', '/auth/callback']

export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) return

  const auth = useAuth()
  auth.restore()

  if (PUBLIC.includes(to.path)) {
    if (to.path === '/masuk' && auth.loggedIn.value) return navigateTo('/')
    return
  }

  if (!auth.loggedIn.value) return navigateTo('/masuk')

  if (!auth.me.value) {
    try {
      await auth.loadMe()
    } catch {
      return auth.logout(false)
    }
  }
})
