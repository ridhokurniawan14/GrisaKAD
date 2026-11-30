<script setup lang="ts">
const { $pwa } = useNuxtApp() as any
const KEY = 'grisakad.install.later'
const hidden = ref(true)
const ios = ref(false)

onMounted(() => {
  const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true
  ios.value = /iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone
  let later = 0
  try { later = Number(localStorage.getItem(KEY) || 0) } catch { /* abaikan */ }
  hidden.value = standalone || Date.now() - later < 7 * 86_400_000
})

const canPrompt = computed(() => !!$pwa && $pwa.showInstallPrompt && !$pwa.isPWAInstalled)
const show = computed(() => !hidden.value && (canPrompt.value || ios.value))

function later() {
  hidden.value = true
  try { localStorage.setItem(KEY, String(Date.now())) } catch { /* abaikan */ }
}
</script>

<template>
  <section v-if="show" class="card mb-4 flex items-center gap-3 p-4">
    <Icon name="download" />
    <div class="min-w-0 flex-1 text-sm">
      <div class="font-bold">Pasang aplikasi GrisaKAD</div>
      <div v-if="canPrompt" class="text-xs muted">Lebih cepat dibuka dari layar utama HP dan siap menerima notifikasi.</div>
      <div v-else class="text-xs muted">Di iPhone: ketuk tombol Bagikan di Safari, lalu pilih “Tambah ke Layar Utama”.</div>
    </div>
    <div class="flex shrink-0 flex-col gap-1">
      <button v-if="canPrompt" class="btn btn-primary !px-3 !py-1.5 text-xs" @click="$pwa.install()">Pasang</button>
      <button class="text-xs font-semibold muted" @click="later">Nanti</button>
    </div>
  </section>
</template>
