<script setup lang="ts">
definePageMeta({ layout: 'blank' })

const auth = useAuth()
const route = useRoute()
const error = ref('')

// Kode login hanya sekali pakai: cegah dijalankan dua kali (mis. reload cepat saat pengembangan).
let started = false

onMounted(async () => {
  if (started) return
  started = true

  const q = route.query
  if (q.error) {
    error.value = q.error === 'access_denied' ? 'Login dibatalkan.' : 'Login ditolak oleh GrisaID.'
    return
  }
  if (typeof q.code !== 'string' || typeof q.state !== 'string') {
    error.value = 'Alamat login tidak lengkap. Silakan masuk lagi.'
    return
  }

  try {
    await auth.handleCallback(q.code, q.state)
    await navigateTo('/', { replace: true })
  } catch (e: any) {
    error.value = e?.message?.startsWith('Sesi') ? e.message : 'Gagal menyelesaikan login. Silakan masuk lagi.'
  }
})
</script>

<template>
  <div class="flex min-h-dvh items-center justify-center px-4">
    <div class="card w-full max-w-sm p-7 text-center">
      <template v-if="!error">
        <div class="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
        <p class="mt-4 text-sm muted">Menyelesaikan login…</p>
      </template>
      <template v-else>
        <p class="text-sm text-rose-600 dark:text-rose-400">{{ error }}</p>
        <NuxtLink to="/masuk" class="btn btn-primary mt-5 w-full">Kembali ke halaman masuk</NuxtLink>
      </template>
    </div>
  </div>
</template>
