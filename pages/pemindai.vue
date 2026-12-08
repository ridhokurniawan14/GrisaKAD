<script setup lang="ts">
useHead({ title: 'Pemindai absen · GrisaKAD' })

interface ScanResult {
  status: 'ok' | 'duplicate' | 'invalid'
  message?: string
  method?: 'qr' | 'manual'
  attendance?: { time: string; status: 'hadir' | 'terlambat' }
  student?: { name: string; nisn: string | null; class: string | null; photo: string | null }
}

const auth = useAuth()
// Petugas tetap (staf/gate) atau siswa/guru yang sedang ditugaskan piket (gate_duty dari /me).
const isStaff = computed(() => ['staff', 'gate'].includes(auth.me.value?.type ?? '') || !!(auth.me.value as any)?.gate_duty)
const hasScope = computed(() => !auth.me.value || auth.me.value.scopes.includes('gate:scan'))

const video = ref<HTMLVideoElement | null>(null)
const manual = ref('')
const manualInput = ref<HTMLInputElement | null>(null)
const cameraOn = ref(false)
const cameraError = ref('')
const busy = ref(false)
const result = ref<ScanResult | null>(null)
const history = ref<{ at: string; name: string; cls: string | null; status: string }[]>([])
const counts = reactive({ ok: 0, late: 0, dup: 0 })

let stream: MediaStream | null = null
let raf = 0
let lastRun = 0
let lastToken = ''
let lastAt = 0
let clearTimer: any = null
let decode: any = null
const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null

function beep(kind: 'ok' | 'warn' | 'bad') {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
    const o = ctx.createOscillator(); const g = ctx.createGain()
    o.frequency.value = kind === 'ok' ? 880 : kind === 'warn' ? 520 : 220
    g.gain.value = 0.08
    o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + (kind === 'bad' ? 0.35 : 0.15))
    setTimeout(() => ctx.close(), 600)
  } catch { /* tanpa suara */ }
  try { navigator.vibrate?.(kind === 'ok' ? 60 : [80, 60, 80]) } catch { /* abaikan */ }
}

async function submit(raw: string) {
  const token = raw.trim()
  if (!token || busy.value) return
  if (token === lastToken && Date.now() - lastAt < 5000) return
  lastToken = token; lastAt = Date.now()
  busy.value = true
  try {
    const res = await auth.api<ScanResult>('id', '/api/v1/gate/scan', { method: 'POST', body: { token } })
    result.value = res
    if (res.status === 'ok') {
      res.attendance?.status === 'terlambat' ? counts.late++ : counts.ok++
      beep(res.attendance?.status === 'terlambat' ? 'warn' : 'ok')
      history.value.unshift({ at: res.attendance!.time, name: res.student!.name, cls: res.student!.class, status: res.attendance!.status })
      history.value = history.value.slice(0, 15)
    } else if (res.status === 'duplicate') { counts.dup++; beep('warn') } else { beep('bad') }
  } catch (e: any) {
    const s = e?.status ?? e?.response?.status
    result.value = { status: 'invalid', message: s === 403 ? 'Anda tidak sedang bertugas piket gerbang.' : 'Gagal menghubungi server. Coba lagi.' }
    beep('bad')
  } finally {
    busy.value = false
    clearTimeout(clearTimer)
    clearTimer = setTimeout(() => { result.value = null }, 4500)
  }
}

function loop(t: number) {
  raf = requestAnimationFrame(loop)
  const v = video.value
  if (!v || !canvas || !decode || v.readyState < 2 || t - lastRun < 130) return
  lastRun = t
  const w = v.videoWidth, h = v.videoHeight
  if (!w || !h) return
  const scale = Math.min(1, 640 / w)
  canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(v, 0, 0, canvas.width, canvas.height)
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const code = decode(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' })
  if (code?.data) submit(code.data)
}

async function startCamera() {
  cameraError.value = ''
  try {
    decode = (await import('jsqr')).default
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false })
    cameraOn.value = true
    await nextTick()
    if (video.value) { video.value.srcObject = stream; await video.value.play() }
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop)
  } catch (e: any) {
    cameraOn.value = false
    cameraError.value = !navigator.mediaDevices ? 'Kamera hanya bisa dipakai lewat HTTPS atau localhost.' : e?.name === 'NotAllowedError' ? 'Izin kamera ditolak. Izinkan kamera di pengaturan browser.' : 'Kamera tidak dapat dibuka.'
  }
}

function stopCamera() {
  cancelAnimationFrame(raf)
  stream?.getTracks().forEach((t) => t.stop())
  stream = null
  cameraOn.value = false
}

function onManual() {
  const v = manual.value
  manual.value = ''
  submit(v)
  nextTick(() => manualInput.value?.focus())
}

// --- Absen manual: siswa tanpa HP / HP mati. Petugas mencocokkan wajah dengan foto resmi. ---
interface Found { id: string; name: string; nisn: string | null; class: string | null; photo: string | null; today: { time: string; status: string } | null }
const mq = ref('')
const found = ref<Found[]>([])
const searching = ref(false)
const mErr = ref('')
let mTimer: any = null
watch(mq, (v) => {
  clearTimeout(mTimer); mErr.value = ''
  if (v.trim().length < 3) { found.value = []; return }
  mTimer = setTimeout(async () => {
    searching.value = true
    try { found.value = (await auth.api<{ data: Found[] }>('id', `/api/v1/gate/students?q=${encodeURIComponent(v.trim())}`)).data }
    catch { mErr.value = 'Pencarian gagal. Coba lagi.' } finally { searching.value = false }
  }, 350)
})
async function markManual(f: Found) {
  if (busy.value || f.today) return
  busy.value = true
  try {
    const res = await auth.api<ScanResult>('id', '/api/v1/gate/manual', { method: 'POST', body: { student: f.id } })
    result.value = res
    if (res.status === 'ok') {
      res.attendance?.status === 'terlambat' ? counts.late++ : counts.ok++
      beep(res.attendance?.status === 'terlambat' ? 'warn' : 'ok')
      history.value.unshift({ at: res.attendance!.time, name: res.student!.name + ' (manual)', cls: res.student!.class, status: res.attendance!.status })
      history.value = history.value.slice(0, 15)
      f.today = { time: res.attendance!.time, status: res.attendance!.status }
    } else { counts.dup++; beep('warn') }
  } catch { mErr.value = 'Gagal mencatat. Coba lagi.' } finally {
    busy.value = false
    clearTimeout(clearTimer); clearTimer = setTimeout(() => { result.value = null }, 4500)
  }
}

// --- Daftar tercatat hari ini (periksa & hapus yang keliru) ---
interface Rec { id: number; name: string; nisn: string | null; class: string | null; status: string; method: string; time: string }
const today = useLoad(async () => (await auth.api<{ data: Rec[] }>('id', '/api/v1/gate/today')).data)
const tq = ref('')
const trows = computed(() => { const t = tq.value.trim().toLowerCase(); return (today.data.value ?? []).filter((r) => !t || r.name.toLowerCase().includes(t) || (r.class ?? '').toLowerCase().includes(t)) })
const tpager = usePager(trows, 10)
watch(tq, () => tpager.reset())
const picked = ref<Set<number>>(new Set())
const allOnPage = computed(() => tpager.slice.value.length > 0 && tpager.slice.value.every((r) => picked.value.has(r.id)))
function togglePage() { const n = new Set(picked.value); tpager.slice.value.forEach((r) => (allOnPage.value ? n.delete(r.id) : n.add(r.id))); picked.value = n }
function toggle(id: number) { const n = new Set(picked.value); n.has(id) ? n.delete(id) : n.add(id); picked.value = n }
const delBusy = ref(false)
const delErr = ref('')
const confirmIds = ref<number[] | null>(null)
function removeIds(ids: number[]) { if (ids.length && !delBusy.value) confirmIds.value = ids }
async function doRemove() {
  const ids = confirmIds.value
  if (!ids?.length) return
  delBusy.value = true; delErr.value = ''
  try {
    await auth.api('id', '/api/v1/gate/attendance/delete', { method: 'POST', body: { ids } })
    picked.value = new Set()
    await today.load(true)
  } catch { delErr.value = 'Gagal menghapus. Coba lagi.' } finally { delBusy.value = false; confirmIds.value = null }
}
watch(history, () => today.load(true), { deep: false })

onMounted(() => manualInput.value?.focus())
onBeforeUnmount(() => { stopCamera(); clearTimeout(clearTimer) })

const tone = computed(() => {
  const r = result.value
  if (!r) return ''
  if (r.status === 'invalid') return 'border-rose-400 bg-rose-50 text-rose-900 dark:bg-rose-500/10 dark:text-rose-200'
  if (r.status === 'duplicate') return 'border-sky-400 bg-sky-50 text-sky-900 dark:bg-sky-500/10 dark:text-sky-200'
  return r.attendance?.status === 'terlambat' ? 'border-amber-400 bg-amber-50 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200' : 'border-emerald-400 bg-emerald-50 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200'
})
const headline = computed(() => {
  const r = result.value
  if (!r) return ''
  if (r.status === 'invalid') return 'Kode tidak valid'
  if (r.status === 'duplicate') return 'Sudah absen hari ini'
  return r.attendance?.status === 'terlambat' ? 'Terlambat' : 'Hadir'
})
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-xl font-bold">Pemindai absen gerbang</h1>

    <div v-if="auth.me.value && !isStaff" class="card p-5 text-sm">Halaman ini khusus petugas gerbang.</div>
    <div v-else-if="!hasScope" class="card p-5 text-sm">Fitur ini perlu masuk ulang sekali.
      <button class="mt-2 block font-semibold underline" @click="auth.logout()">Keluar dan masuk lagi</button>
    </div>

    <template v-else>
      <section class="card space-y-3 p-4">
        <div class="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-black">
          <video v-show="cameraOn" ref="video" class="h-full w-full object-cover" playsinline muted />
          <div v-if="!cameraOn" class="flex h-full flex-col items-center justify-center gap-2 p-4 text-center text-sm text-white/80">
            <Icon name="scan" />
            Kamera belum aktif
          </div>
          <div v-if="cameraOn" class="pointer-events-none absolute inset-[18%] rounded-2xl border-2 border-white/70" />
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button v-if="!cameraOn" class="btn btn-primary" @click="startCamera">Aktifkan kamera</button>
          <button v-else class="btn btn-ghost" @click="stopCamera">Matikan kamera</button>
          <form class="flex min-w-0 flex-1 gap-2" @submit.prevent="onManual">
            <input ref="manualInput" v-model="manual" type="text" autocomplete="off" inputmode="none" placeholder="Scanner USB: arahkan ke QR" class="min-w-0 flex-1 rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-zinc-700">
          </form>
        </div>
        <p v-if="cameraError" class="text-sm text-rose-600 dark:text-rose-400">{{ cameraError }}</p>
      </section>

      <section v-if="result" class="rounded-2xl border-2 p-4" :class="tone" role="status">
        <div class="flex items-center gap-4">
          <img v-if="result.student?.photo" :src="result.student.photo" alt="" class="h-24 w-[4.5rem] shrink-0 rounded-lg object-cover">
          <div class="min-w-0">
            <div class="text-xs font-bold uppercase tracking-wider opacity-80">{{ headline }}<template v-if="result.attendance"> · {{ result.attendance.time }}</template></div>
            <div v-if="result.student" class="truncate text-xl font-extrabold">{{ result.student.name }}</div>
            <div v-if="result.student" class="text-sm opacity-90">{{ result.student.class ?? 'Belum ada kelas' }}<template v-if="result.student.nisn"> · {{ result.student.nisn }}</template></div>
            <div v-if="result.method === 'manual'" class="text-xs font-semibold opacity-80">Dicatat manual</div>
            <div v-if="result.message" class="text-sm">{{ result.message }}</div>
          </div>
        </div>
      </section>

      <section class="card space-y-3 p-4">
        <div>
          <h3 class="text-sm font-bold">Absen manual (tanpa HP / baterai habis)</h3>
          <p class="text-xs muted">Cari nama atau NISN, cocokkan wajah dengan foto, lalu tekan “Catat hadir”.</p>
        </div>
        <input v-model="mq" type="search" autocomplete="off" placeholder="Ketik nama atau NISN (min. 3 huruf)" class="w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2.5 text-sm dark:border-zinc-700">
        <p v-if="mErr" class="text-sm text-rose-600 dark:text-rose-400">{{ mErr }}</p>
        <p v-else-if="searching" class="text-xs muted">Mencari…</p>
        <ul v-if="found.length" class="divide-y divide-slate-100 dark:divide-zinc-800">
          <li v-for="f in found" :key="f.id" class="flex items-center gap-3 py-2.5">
            <img v-if="f.photo" :src="f.photo" alt="" class="h-16 w-12 shrink-0 rounded-md object-cover">
            <div v-else class="flex h-16 w-12 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[10px] muted dark:bg-zinc-800">Tanpa foto</div>
            <div class="min-w-0 flex-1"><div class="truncate text-sm font-semibold">{{ f.name }}</div><div class="text-xs muted">{{ f.class ?? '-' }} · {{ f.nisn ?? '-' }}</div></div>
            <span v-if="f.today" class="shrink-0 text-xs font-semibold text-sky-600">Sudah absen {{ f.today.time }}</span>
            <button v-else class="btn btn-primary shrink-0 !px-3 !py-2 text-xs" :disabled="busy" @click="markManual(f)">Catat hadir</button>
          </li>
        </ul>
        <p v-else-if="mq.trim().length >= 3 && !searching && !mErr" class="text-xs muted">Tidak ada siswa yang cocok.</p>
      </section>

      <section class="grid grid-cols-3 gap-3 text-center text-sm">
        <div class="card p-3"><div class="text-2xl font-extrabold text-emerald-600">{{ counts.ok }}</div><div class="text-xs muted">Hadir</div></div>
        <div class="card p-3"><div class="text-2xl font-extrabold text-amber-600">{{ counts.late }}</div><div class="text-xs muted">Terlambat</div></div>
        <div class="card p-3"><div class="text-2xl font-extrabold text-sky-600">{{ counts.dup }}</div><div class="text-xs muted">Ulang</div></div>
      </section>

      <section class="card">
        <div class="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 dark:border-zinc-800">
          <h3 class="text-sm font-bold">Tercatat hari ini <span class="font-normal muted">({{ today.data.value?.length ?? 0 }})</span></h3>
          <button v-if="picked.size" class="rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60" :disabled="delBusy" @click="removeIds([...picked])">Hapus {{ picked.size }} terpilih</button>
        </div>
        <div class="p-3"><input v-model="tq" type="search" placeholder="Cari nama atau kelas" class="w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-zinc-700"></div>
        <p v-if="delErr" class="px-4 pb-2 text-sm text-rose-600 dark:text-rose-400">{{ delErr }}</p>
        <div v-if="today.loading.value && !today.data.value" class="px-4 pb-4 text-sm muted">Memuat…</div>
        <div v-else-if="today.error.value && !today.data.value" class="px-4 pb-4 text-sm text-rose-600 dark:text-rose-400">{{ today.error.value }}</div>
        <template v-else>
          <label v-if="tpager.slice.value.length" class="flex items-center gap-2 border-y border-slate-100 px-4 py-2 text-xs muted dark:border-zinc-800"><input type="checkbox" :checked="allOnPage" @change="togglePage"> Pilih semua di halaman ini</label>
          <ul class="divide-y divide-slate-100 text-sm dark:divide-zinc-800">
            <li v-for="r in tpager.slice.value" :key="r.id" class="flex items-center gap-3 px-4 py-2.5">
              <input type="checkbox" :checked="picked.has(r.id)" @change="toggle(r.id)">
              <span class="min-w-0 flex-1"><span class="block truncate font-medium">{{ r.name }}</span><span class="text-xs muted">{{ r.class ?? '-' }}<template v-if="r.method === 'manual'"> · manual</template></span></span>
              <span class="shrink-0 text-xs"><span :class="r.status === 'terlambat' ? 'text-amber-600' : 'text-emerald-600'" class="font-semibold">{{ r.status === 'terlambat' ? 'Terlambat' : 'Hadir' }}</span> · {{ r.time }}</span>
              <button class="shrink-0 rounded-lg border border-rose-300 px-2 py-1 text-[11px] font-semibold text-rose-600 dark:border-rose-500/40 dark:text-rose-400" :disabled="delBusy" @click="removeIds([r.id])">Hapus</button>
            </li>
            <li v-if="!trows.length" class="px-4 py-5 text-center text-sm muted">Belum ada catatan.</li>
          </ul>
          <div class="px-4"><Pager v-model:page="tpager.page.value" :pages="tpager.pages.value" :total="tpager.total.value" :size="tpager.size" /></div>
        </template>
      </section>
    </template>

    <ConfirmDialog :open="!!confirmIds" danger :busy="delBusy" title="Hapus catatan absen?" :text="`${confirmIds?.length ?? 0} catatan akan dihapus. Siswa yang dihapus dapat memindai ulang.`" confirm-label="Ya, hapus" @confirm="doRemove" @cancel="confirmIds = null" />
  </div>
</template>