// GrisaKAD — web yang menyesuaikan layar (sidebar di laptop) dan berperilaku seperti aplikasi (PWA) di HP.
// Semua panggilan API lewat proxy Nitro (/proxy/id/* dan /proxy/pay/*) sehingga tidak perlu CORS di GrisaID / GrisaPay.
const GRISAID = (process.env.GRISAID_URL || 'http://grisaid.test').replace(/\/$/, '')
const GRISAPAY = (process.env.GRISAPAY_URL || 'http://grisapay.test').replace(/\/$/, '')

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  ssr: false,
  devtools: { enabled: false },
  experimental: { appManifest: false }, // tidak dipakai; mematikan pesan galat "#app-manifest" di mode dev
  modules: ['@nuxtjs/tailwindcss', '@vite-pwa/nuxt'],
  css: ['~/assets/css/app.css'],

  runtimeConfig: {
    public: {
      // Alamat GrisaID yang dibuka BROWSER (halaman login). Panggilan API memakai proxy di bawah.
      grisaidUrl: GRISAID,
      clientId: process.env.NUXT_PUBLIC_CLIENT_ID || '01a217c0-0d96-780c-bb73-1b8f31fc973c',
    },
  },

  routeRules: {
    '/proxy/id/**': { proxy: `${GRISAID}/**` },
    '/proxy/pay/**': { proxy: `${GRISAPAY}/**` },
  },

  app: {
    head: {
      htmlAttrs: { lang: 'id' },
      title: 'GrisaKAD',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#3b82f6' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-title', content: 'GrisaKAD' },
      ],
      // Terapkan tema sebelum halaman tampil supaya tidak berkedip (terang → gelap).
      script: [{
        innerHTML: "try{var t=localStorage.getItem('grisakad.theme')||'system';var d=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d)}catch(e){}",
      }],
    },
  },

  vite: {
    server: { allowedHosts: ['.test', 'localhost'] },
  },

  pwa: {
    devOptions: { enabled: true, type: 'module' },
    registerType: 'autoUpdate',
    manifest: {
      name: 'GrisaKAD',
      short_name: 'GrisaKAD',
      description: 'Sistem akademik SMK PGRI 1 Giri Banyuwangi',
      lang: 'id',
      theme_color: '#3b82f6',
      background_color: '#0b0b0d',
      display: 'standalone',
      orientation: 'portrait',
      start_url: '/',
      icons: [
        { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        { src: 'pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    workbox: {
      navigateFallback: '/',
      navigateFallbackDenylist: [/^\/proxy\//],
      globPatterns: ['**/*.{js,css,html,png,svg,ico}'],
    },
    client: { installPrompt: true },
    devOptions: { enabled: false },
  },
})
