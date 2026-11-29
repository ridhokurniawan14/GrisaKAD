<script setup lang="ts">
const props = defineProps<{ error: { statusCode?: number; statusMessage?: string } }>()
const code = computed(() => props.error?.statusCode ?? 500)
const title = computed(() => (code.value === 403 ? 'Tidak punya izin' : code.value === 404 ? 'Halaman tidak ditemukan' : 'Terjadi kesalahan'))
const text = computed(() => (code.value === 403
  ? 'Akun Anda tidak memiliki izin untuk membuka halaman ini.'
  : code.value === 404 ? 'Alamat yang Anda buka tidak tersedia.' : 'Coba muat ulang. Bila berulang, hubungi admin sekolah.'))
const home = () => clearError({ redirect: '/' })
</script>

<template>
  <div class="flex min-h-dvh items-center justify-center bg-slate-50 p-6 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
    <div class="card w-full max-w-sm space-y-3 p-8 text-center">
      <div class="text-5xl font-extrabold text-amber-500">{{ code }}</div>
      <h1 class="text-lg font-bold">{{ title }}</h1>
      <p class="text-sm muted">{{ text }}</p>
      <button class="btn btn-primary w-full" @click="home">Kembali ke beranda</button>
    </div>
  </div>
</template>
