export default defineNuxtPlugin(() => {
  const { restore, refresh, brand } = useBrand()
  useTheme().init()
  restore()
  refresh()

  // Ikon tab browser = logo sekolah (dari GrisaID); cadangan: ikon bawaan.
  useHead({
    link: [
      { rel: 'icon', href: () => brand.value.logo || '/favicon.png' },
      { rel: 'apple-touch-icon', href: () => brand.value.logo || '/pwa-192x192.png' },
    ],
  })
})
