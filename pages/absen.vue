<script setup lang="ts">
useHead({ title: 'QR absen · GrisaKAD' })

interface GateToken { token: string; ttl: number; today: { time: string; status: string } | null }

const auth = useAuth()
const photo = usePhoto()
const qr = ref<string | null>(null)
const today = ref<GateToken['today']>(null)
const left = ref(0)
const ttl = ref(45)
const error = ref('')
const big = ref(false)
const showAnyway = ref(false)
let timer: any = null
let refreshing = false
let wake: any = null

async function refresh() {
  if (refreshing) return
  refreshing = true
  try {
    const res = (await auth.api<{ data: GateToken }>('id', '/api/v1/me/gate-token')).data
    const QR = (await import('qrcode')).default
    qr.value = await QR.toDataURL(res.token, { margin: 2, width: 640, errorCorrectionLevel: 'M' })
    today.value = res.today
    ttl.value = res.ttl
    left.value = res.ttl
    error.value = ''
  } catch (e: any) {
    const s = e?.status ?? e?.response?.status
    error.value = s === 404 ? 'Fitur ini hanya untuk akun siswa.' : 'Tidak dapat memuat QR. Periksa koneksi internet lalu coba lagi.'
    qr.value = null
  } finally {
    refreshing = false
  }
}

let polls = 0
let polling = false
// Cek status absen tiap ±3 detik selama belum tercatat, supaya layar langsung berubah "Sudah absen" setelah dipindai.
async function pollStatus() {
  if (polling || today.value) return
  polling = true
  try {
    const r = (await auth.api<{ data: { today: GateToken['today'] } }>('id', '/api/v1/me/gate-status')).data
    if (r.today) { today.value = r.today; showAnyway.value = false; try { navigator.vibrate?.([80, 40, 80]) } catch { /* abaikan */ } }
  } catch { /* coba lagi di putaran berikutnya */ } finally { polling = false }
}

function tick() {
  if (document.visibilityState !== 'visible') return
  left.value = Math.max(0, left.value - 1)
  if (left.value <= 8) refresh() // perbarui sebelum kedaluwarsa
  if (++polls % 3 === 0) pollStatus()
}

const onVisible = () => { if (document.visibilityState === 'visible') refresh() }

onMounted(async () => {
  photo.load()
  await refresh()
  timer = setInterval(tick, 1000)
  document.addEventListener('visibilitychange', onVisible)
  try { wake = await (navigator as any).wakeLock?.request('screen') } catch { /* tidak didukung */ }
})
onBeforeUnmount(() => {
  clearInterval(timer)
  document.removeEventListener('visibilitychange', onVisible)
  try { wake?.release() } catch { /* abaikan */ }
})

const pct = computed(() => Math.round((left.value / ttl.value) * 100))
const done = computed(() => !!today.value && !showAnyway.value)
const statusLabel = (s: string) => (s === 'terlambat' ? 'Terlambat' : 'Hadir')
</script>

<template>
  <div class="space-y-4">
    <NuxtLink to="/" class="inline-flex items-center gap-1 text-sm font-medium text-amber-700 dark:text-amber-300"><Icon name="back" /> Beranda</NuxtLink>
    <h1 class="text-xl font-bold">QR absen</h1>

    <div v-if="error" class="card space-y-3 p-5 text-sm">
      <p class="text-rose-600 dark:text-rose-400">{{ error }}</p>
      <button class="btn btn-primary" @click="refresh()">Coba lagi</button>
    </div>

    <template v-else>
      <section v-if="done" class="card space-y-3 p-5 text-center">
        <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-2xl text-emerald-600">✓</div>
        <div class="text-lg font-bold">Sudah absen masuk</div>
        <p class="text-sm muted">Pukul {{ today?.time }} · {{ statusLabel(today?.status ?? '') }}</p>
        <button class="btn btn-ghost" @click="showAnyway = true">Tampilkan QR lagi</button>
      </section>

      <section v-else class="card space-y-4 p-5">
        <p class="text-center text-sm muted">Tunjukkan layar ini ke petugas gerbang. Kode berganti otomatis.</p>
        <button v-if="qr" type="button" class="mx-auto block w-full max-w-xs rounded-2xl bg-white p-3 shadow-inner" aria-label="Perbesar QR" @click="big = true">
          <img :src="qr" alt="Kode QR absen" class="w-full" style="image-rendering: pixelated">
        </button>
        <div v-else class="mx-auto aspect-square w-full max-w-xs animate-pulse rounded-2xl bg-slate-200 dark:bg-zinc-800" />

        <div class="mx-auto w-full max-w-xs">
          <div class="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800"><div class="h-full rounded-full bg-amber-500 transition-all duration-1000 ease-linear" :style="{ width: pct + '%' }" /></div>
          <div class="mt-1 text-center text-xs muted">Diperbarui otomatis · {{ left }} dtk</div>
        </div>

        <div class="flex items-center justify-center gap-3 border-t border-slate-100 pt-4 dark:border-zinc-800">
          <Avatar :name="auth.me.value?.name" size="sm" />
          <div class="min-w-0 text-left text-sm">
            <div class="truncate font-semibold">{{ auth.me.value?.name }}</div>
            <div class="truncate text-xs muted">{{ auth.me.value?.student?.class ?? '' }}<template v-if="auth.me.value?.student?.nisn"> · NISN {{ auth.me.value.student.nisn }}</template></div>
          </div>
        </div>
        <p class="text-center text-xs muted">Ketuk QR untuk memperbesar. Jangan membagikan tangkapan layar: kode kedaluwarsa dalam hitungan detik.</p>
      </section>
    </template>

    <div v-if="big && qr" class="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-white p-6" @click="big = false">
      <img :src="qr" alt="Kode QR absen" class="w-full max-w-[min(90vw,70vh)]" style="image-rendering: pixelated">
      <div class="text-sm text-slate-500">Berganti dalam {{ left }} dtk · ketuk untuk menutup</div>
    </div>
  </div>
</template>
