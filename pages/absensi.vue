<script setup lang="ts">
useHead({ title: 'Absensi kelas · GrisaKAD' })

interface Recap { from: string; to: string; school_days: number; students: { id: string; name: string; nisn: string | null; hadir: number; terlambat: number; sakit: number; izin: number; alpa: number }[] }
interface Day { date: string; students: { id: string; name: string; nisn: string | null; status: string | null; method: string | null; time: string | null }[] }

const auth = useAuth()
const classes = computed(() => auth.me.value?.classrooms ?? [])
const picked = ref(0)
const classId = computed(() => classes.value[picked.value]?.id ?? '')
const tab = ref<'rekap' | 'harian' | 'izin'>('rekap')

// --- Rekap ---
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const today = new Date()
const presets = [
  { k: 'bulan', l: 'Bulan ini', range: () => [iso(new Date(today.getFullYear(), today.getMonth(), 1)), iso(today)] },
  { k: 'lalu', l: 'Bulan lalu', range: () => [iso(new Date(today.getFullYear(), today.getMonth() - 1, 1)), iso(new Date(today.getFullYear(), today.getMonth(), 0))] },
  { k: '7', l: '7 hari', range: () => [iso(new Date(today.getTime() - 6 * 864e5)), iso(today)] },
  { k: 'semua', l: 'Semester ini', range: () => [iso(new Date(today.getFullYear(), today.getMonth() >= 6 ? 6 : 0, 1)), iso(today)] },
]
const preset = ref('bulan')
const from = ref(presets[0].range()[0])
const to = ref(presets[0].range()[1])
function choose(k: string) { preset.value = k; const [f, t] = presets.find((p) => p.k === k)!.range(); from.value = f; to.value = t }

const recap = useLoad(async () => classId.value
  ? (await auth.api<{ data: Recap }>('id', `/api/v1/me/class-attendance?class=${encodeURIComponent(String(classId.value))}&from=${from.value}&to=${to.value}`)).data
  : null)
watch([classId, from, to], () => recap.load())

type SortKey = 'alpa' | 'sakit' | 'izin' | 'terlambat' | 'hadir' | 'nama'
const sort = ref<SortKey>('alpa')
const sorts: { k: SortKey; l: string }[] = [{ k: 'alpa', l: 'Alpa' }, { k: 'sakit', l: 'Sakit' }, { k: 'izin', l: 'Izin' }, { k: 'terlambat', l: 'Terlambat' }, { k: 'hadir', l: 'Hadir' }, { k: 'nama', l: 'Nama' }]
const q = ref('')
const rows = computed(() => {
  const term = q.value.trim().toLowerCase()
  const list = (recap.data.value?.students ?? []).filter((s) => !term || s.name.toLowerCase().includes(term))
  return [...list].sort((a, b) => sort.value === 'nama' ? a.name.localeCompare(b.name) : (b[sort.value] - a[sort.value]) || a.name.localeCompare(b.name))
})
const pager = usePager(rows, 15)
watch([q, sort, classId, from, to], () => pager.reset())

const totals = computed(() => {
  const l = recap.data.value?.students ?? []
  const sum = (k: 'hadir' | 'terlambat' | 'sakit' | 'izin' | 'alpa') => l.reduce((a, s) => a + s[k], 0)
  const slots = (recap.data.value?.school_days ?? 0) * l.length
  const present = sum('hadir') + sum('terlambat')
  return { hadir: sum('hadir'), terlambat: sum('terlambat'), sakit: sum('sakit'), izin: sum('izin'), alpa: sum('alpa'), pct: slots ? Math.round((present / slots) * 100) : 0 }
})
const rate = (s: Recap['students'][number]) => { const d = recap.data.value?.school_days ?? 0; return d ? Math.round(((s.hadir + s.terlambat) / d) * 100) : 0 }

// --- Harian ---
const date = ref(iso(today))
const day = useLoad(async () => classId.value
  ? (await auth.api<{ data: Day }>('id', `/api/v1/me/class-attendance/day?class=${encodeURIComponent(String(classId.value))}&date=${date.value}`)).data
  : null)
watch([classId, date], () => day.load())
const dq = ref('')
const dayAll = computed(() => day.data.value?.students ?? [])
const dayRows = computed(() => { const t = dq.value.trim().toLowerCase(); return dayAll.value.filter((s) => !t || s.name.toLowerCase().includes(t)) })
const dpager = usePager(dayRows, 15)
watch([classId, date, dq], () => dpager.reset())
const dayCount = computed(() => {
  const c = { hadir: 0, terlambat: 0, sakit: 0, izin: 0, belum: 0 }
  dayAll.value.forEach((s) => { if (s.status === 'hadir') c.hadir++; else if (s.status === 'terlambat') c.terlambat++; else if (s.status === 'sakit') c.sakit++; else if (s.status === 'izin') c.izin++; else c.belum++ })
  return c
})
const marking = ref('')
const markErr = ref('')
async function mark(id: string, status: 'sakit' | 'izin' | null) {
  marking.value = id; markErr.value = ''
  try {
    await auth.api('id', '/api/v1/me/class-attendance/day', { method: 'PUT', body: { class: classId.value, date: date.value, student: id, status } })
    await day.load(true)
    recap.load(true)
  } catch (e: any) {
    markErr.value = e?.data?.message ?? 'Gagal menyimpan. Coba lagi.'
  } finally { marking.value = '' }
}
// --- Sakit/izin per rentang tanggal (diinput wali kelas dari surat wali murid) ---
interface Leave { id: number; type: 'sakit' | 'izin'; from: string; to: string; note: string | null; has_letter: boolean; phase: 'selesai' | 'berlangsung' | 'akan_datang'; student: { id: string; name: string } }
const leaves = useLoad(async () => classId.value
  ? (await auth.api<{ data: Leave[] }>('id', `/api/v1/me/leaves?class=${encodeURIComponent(String(classId.value))}`)).data
  : [])
watch(classId, () => leaves.load())
const lf = reactive({ student: '', type: 'sakit' as 'sakit' | 'izin', from: iso(today), to: iso(today), note: '' })
watch(() => lf.from, (v) => { if (lf.to < v) lf.to = v })
const letter = ref<File | null>(null)
const fileEl = ref<HTMLInputElement | null>(null)
const lfBusy = ref(false)
const lfErr = ref('')
const lfOk = ref('')
const errMsg = (e: any) => { const er = e?.data?.errors; return (er && (Object.values(er)[0] as string[])[0]) || e?.data?.message || 'Gagal menyimpan. Coba lagi.' }
const lfDays = computed(() => { const a = new Date(lf.from), b = new Date(lf.to); return Number.isNaN(a.getTime()) || Number.isNaN(b.getTime()) ? 0 : Math.round((b.getTime() - a.getTime()) / 864e5) + 1 })

async function saveLeave() {
  lfErr.value = ''; lfOk.value = ''
  if (!lf.student) { lfErr.value = 'Pilih siswa terlebih dahulu.'; return }
  const fd = new FormData()
  fd.append('student', lf.student); fd.append('type', lf.type); fd.append('from', lf.from); fd.append('to', lf.to)
  if (lf.note.trim()) fd.append('note', lf.note.trim())
  if (letter.value) fd.append('letter', letter.value)
  lfBusy.value = true
  try {
    const r = await auth.api<{ applied: number; skipped: string[] }>('id', '/api/v1/me/leaves', { method: 'POST', body: fd })
    lfOk.value = `Tersimpan: ${r.applied} hari sekolah ditandai ${lf.type}.${r.skipped.length ? ` ${r.skipped.length} hari dilewati karena siswa sudah tercatat hadir.` : ''}`
    lf.note = ''; letter.value = null; if (fileEl.value) fileEl.value.value = ''
    await leaves.load(true); day.load(true); recap.load(true)
  } catch (e: any) { lfErr.value = errMsg(e) } finally { lfBusy.value = false }
}

const delTarget = ref<Leave | null>(null)
const delBusy = ref(false)
async function cancelLeave() {
  if (!delTarget.value) return
  delBusy.value = true
  try {
    await auth.api('id', `/api/v1/me/leaves/${delTarget.value.id}`, { method: 'DELETE' })
    delTarget.value = null
    await leaves.load(true); day.load(true); recap.load(true)
  } catch (e: any) { lfErr.value = errMsg(e); delTarget.value = null } finally { delBusy.value = false }
}

const preview = ref<{ url: string; pdf: boolean } | null>(null)
async function openLetter(id: number) {
  lfErr.value = ''
  try {
    const blob = await auth.api<Blob>('id', `/api/v1/me/leaves/${id}/letter`, { responseType: 'blob' })
    preview.value = { url: URL.createObjectURL(blob), pdf: blob.type === 'application/pdf' }
  } catch { lfErr.value = 'Surat tidak dapat dibuka.' }
}
function closePreview() { if (preview.value) URL.revokeObjectURL(preview.value.url); preview.value = null }
onBeforeUnmount(closePreview)
const phaseText = (p: Leave['phase']) => p === 'berlangsung' ? 'Berlangsung' : p === 'akan_datang' ? 'Akan datang' : 'Selesai'
const range = (l: Leave) => l.from === l.to ? fmt(l.from) : `${fmt(l.from)} – ${fmt(l.to)}`

const statusTone = (s: string | null) => s === 'hadir' ? 'text-emerald-600 dark:text-emerald-400' : s === 'terlambat' ? 'text-amber-600 dark:text-amber-400' : s === 'sakit' ? 'text-sky-600 dark:text-sky-400' : s === 'izin' ? 'text-violet-600 dark:text-violet-400' : 'text-rose-600 dark:text-rose-400'
const statusText = (s: string | null) => s === 'hadir' ? 'Hadir' : s === 'terlambat' ? 'Terlambat' : s === 'sakit' ? 'Sakit' : s === 'izin' ? 'Izin' : 'Belum / Alpa'

const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const fmt = (d: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d); return m ? `${Number(m[3])} ${bulan[Number(m[2]) - 1]} ${m[1]}` : d }
</script>

<template>
  <div>
    <h1 class="mb-1 text-xl font-bold">Absensi kelas</h1>

    <div v-if="!classes.length" class="card p-5 text-sm muted">Anda belum ditetapkan sebagai wali kelas pada tahun ajaran aktif.</div>
    <template v-else>
      <div v-if="classes.length > 1" class="mb-3 flex gap-2 overflow-x-auto">
        <button v-for="(c, i) in classes" :key="c.id" class="btn btn-ghost whitespace-nowrap" :class="{ '!border-amber-500 !text-amber-700 dark:!text-amber-300': i === picked }" @click="picked = i">{{ c.name }}</button>
      </div>

      <div class="mb-3 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 text-sm font-semibold dark:bg-zinc-800">
        <button class="rounded-lg py-2" :class="tab === 'rekap' ? 'bg-white shadow dark:bg-zinc-900' : 'muted'" @click="tab = 'rekap'">Rekap</button>
        <button class="rounded-lg py-2" :class="tab === 'harian' ? 'bg-white shadow dark:bg-zinc-900' : 'muted'" @click="tab = 'harian'">Harian</button>
        <button class="rounded-lg py-2" :class="tab === 'izin' ? 'bg-white shadow dark:bg-zinc-900' : 'muted'" @click="tab = 'izin'">Sakit/izin</button>
      </div>

      <!-- REKAP -->
      <template v-if="tab === 'rekap'">
        <div class="flex gap-2 overflow-x-auto pb-1">
          <button v-for="p in presets" :key="p.k" class="whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold" :class="preset === p.k ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300' : 'border-slate-200 text-slate-600 dark:border-zinc-700 dark:text-zinc-300'" @click="choose(p.k)">{{ p.l }}</button>
        </div>
        <div class="mt-2 flex items-center gap-2 text-xs">
          <input v-model="from" type="date" :max="to" class="rounded-lg border border-slate-200 bg-transparent px-2 py-1.5 dark:border-zinc-700" @change="preset = ''">
          <span class="muted">s/d</span>
          <input v-model="to" type="date" :min="from" :max="iso(today)" class="rounded-lg border border-slate-200 bg-transparent px-2 py-1.5 dark:border-zinc-700" @change="preset = ''">
        </div>

        <Skeleton v-if="recap.loading.value && !recap.data.value" class="mt-3" />
        <div v-else-if="recap.error.value && !recap.data.value" class="card mt-3 p-5 text-sm text-rose-600 dark:text-rose-400">{{ recap.error.value }}</div>
        <template v-else-if="recap.data.value">
          <section class="card mt-3 p-5">
            <div class="flex items-baseline justify-between"><div class="text-xs uppercase tracking-wide muted">{{ fmt(recap.data.value.from) }} – {{ fmt(recap.data.value.to) }}</div><span class="text-xs muted">{{ recap.data.value.school_days }} hari sekolah</span></div>
            <div class="mt-2 text-3xl font-extrabold">{{ totals.pct }}<span class="text-lg">%</span> <span class="text-sm font-medium muted">rata-rata kehadiran</span></div>
            <div class="mt-3 grid grid-cols-5 gap-1 text-center text-sm">
              <div><div class="font-extrabold text-emerald-600 dark:text-emerald-400">{{ totals.hadir }}</div><div class="text-[11px] muted">Hadir</div></div>
              <div><div class="font-extrabold text-amber-600 dark:text-amber-400">{{ totals.terlambat }}</div><div class="text-[11px] muted">Telat</div></div>
              <div><div class="font-extrabold text-sky-600 dark:text-sky-400">{{ totals.sakit }}</div><div class="text-[11px] muted">Sakit</div></div>
              <div><div class="font-extrabold text-violet-600 dark:text-violet-400">{{ totals.izin }}</div><div class="text-[11px] muted">Izin</div></div>
              <div><div class="font-extrabold text-rose-600 dark:text-rose-400">{{ totals.alpa }}</div><div class="text-[11px] muted">Alpa</div></div>
            </div>
            <p class="mt-3 text-[11px] muted">Hari sekolah = hari yang ada pemindaian gerbang. Alpa = hari sekolah tanpa catatan hadir/sakit/izin. Catat sakit/izin di tab “Harian” (satu hari) atau “Sakit/izin” (beberapa hari).</p>
          </section>

          <div class="relative mt-3">
            <Icon name="search" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input v-model="q" type="search" placeholder="Cari nama siswa" class="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none focus:border-amber-500 dark:border-zinc-700 dark:bg-zinc-900">
          </div>
          <div class="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
            <span class="shrink-0 text-xs muted">Urutkan:</span>
            <button v-for="s in sorts" :key="s.k" class="whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold" :class="sort === s.k ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300' : 'border-slate-200 text-slate-600 dark:border-zinc-700 dark:text-zinc-300'" @click="sort = s.k">{{ s.l }}</button>
          </div>

          <Pager v-model:page="pager.page.value" :pages="pager.pages.value" :total="pager.total.value" :size="pager.size" />
          <section class="card mt-2 divide-y divide-slate-100 dark:divide-zinc-800">
            <div v-for="(s, i) in pager.slice.value" :key="s.id" class="p-3">
              <div class="flex items-center justify-between gap-2">
                <span class="min-w-0 truncate font-semibold"><span class="mr-1.5 text-xs font-normal muted">{{ (pager.page.value - 1) * pager.size + i + 1 }}.</span>{{ s.name }}</span>
                <span class="shrink-0 text-xs font-semibold muted">{{ rate(s) }}%</span>
              </div>
              <div class="mt-1.5 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                <span class="rounded-full bg-emerald-500/10 px-2 py-0.5 text-emerald-700 dark:text-emerald-300">Hadir {{ s.hadir }}</span>
                <span class="rounded-full bg-amber-500/10 px-2 py-0.5 text-amber-700 dark:text-amber-300">Telat {{ s.terlambat }}</span>
                <span class="rounded-full bg-sky-500/10 px-2 py-0.5 text-sky-700 dark:text-sky-300">Sakit {{ s.sakit }}</span>
                <span class="rounded-full bg-violet-500/10 px-2 py-0.5 text-violet-700 dark:text-violet-300">Izin {{ s.izin }}</span>
                <span class="rounded-full px-2 py-0.5" :class="s.alpa ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300' : 'bg-slate-100 muted dark:bg-zinc-800'">Alpa {{ s.alpa }}</span>
              </div>
            </div>
            <div v-if="!rows.length" class="p-5 text-center text-sm muted">Belum ada data pada periode ini.</div>
          </section>
          <Pager v-model:page="pager.page.value" :pages="pager.pages.value" :total="pager.total.value" :size="pager.size" />
        </template>
      </template>

      <!-- HARIAN -->
      <template v-else-if="tab === 'harian'">
        <div class="flex items-center gap-2">
          <input v-model="date" type="date" :max="iso(today)" class="rounded-lg border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-zinc-700">
          <span class="text-xs muted">{{ fmt(date) }}</span>
        </div>
        <section class="card mt-3 grid grid-cols-5 gap-1 p-4 text-center text-sm">
          <div><div class="font-extrabold text-emerald-600 dark:text-emerald-400">{{ dayCount.hadir }}</div><div class="text-[11px] muted">Hadir</div></div>
          <div><div class="font-extrabold text-amber-600 dark:text-amber-400">{{ dayCount.terlambat }}</div><div class="text-[11px] muted">Telat</div></div>
          <div><div class="font-extrabold text-sky-600 dark:text-sky-400">{{ dayCount.sakit }}</div><div class="text-[11px] muted">Sakit</div></div>
          <div><div class="font-extrabold text-violet-600 dark:text-violet-400">{{ dayCount.izin }}</div><div class="text-[11px] muted">Izin</div></div>
          <div><div class="font-extrabold text-rose-600 dark:text-rose-400">{{ dayCount.belum }}</div><div class="text-[11px] muted">Belum</div></div>
        </section>
        <div class="relative mt-3">
          <Icon name="search" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input v-model="dq" type="search" placeholder="Cari nama siswa" class="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none focus:border-amber-500 dark:border-zinc-700 dark:bg-zinc-900">
        </div>
        <p v-if="markErr" class="mt-2 text-sm text-rose-600 dark:text-rose-400">{{ markErr }}</p>

        <Skeleton v-if="day.loading.value && !day.data.value" class="mt-3" />
        <div v-else-if="day.error.value && !day.data.value" class="card mt-3 p-5 text-sm text-rose-600 dark:text-rose-400">{{ day.error.value }}</div>
        <template v-else>
          <Pager v-model:page="dpager.page.value" :pages="dpager.pages.value" :total="dpager.total.value" :size="dpager.size" />
          <section class="card mt-2 divide-y divide-slate-100 dark:divide-zinc-800">
            <div v-for="s in dpager.slice.value" :key="s.id" class="flex items-center justify-between gap-2 p-3">
              <div class="min-w-0">
                <div class="truncate font-semibold">{{ s.name }}</div>
                <div class="text-xs font-semibold" :class="statusTone(s.status)">{{ statusText(s.status) }}<template v-if="s.time"> · {{ s.time }}</template><template v-if="s.method === 'manual'"> · manual</template></div>
              </div>
              <div v-if="s.status !== 'hadir' && s.status !== 'terlambat'" class="flex shrink-0 gap-1.5">
                <button class="rounded-lg border px-2.5 py-1.5 text-xs font-semibold" :class="s.status === 'sakit' ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300' : 'border-slate-200 dark:border-zinc-700'" :disabled="marking === s.id" @click="mark(s.id, s.status === 'sakit' ? null : 'sakit')">Sakit</button>
                <button class="rounded-lg border px-2.5 py-1.5 text-xs font-semibold" :class="s.status === 'izin' ? 'border-violet-500 bg-violet-500/15 text-violet-700 dark:text-violet-300' : 'border-slate-200 dark:border-zinc-700'" :disabled="marking === s.id" @click="mark(s.id, s.status === 'izin' ? null : 'izin')">Izin</button>
              </div>
            </div>
          </section>
          <p class="mt-2 text-[11px] muted">Ketuk Sakit/Izin untuk menandai; ketuk lagi untuk membatalkan (kembali dihitung alpa). Siswa yang sudah dipindai tidak dapat diubah.</p>
        </template>
      </template>

      <!-- SAKIT / IZIN RENTANG -->
      <template v-else>
        <section class="card p-4">
          <h2 class="font-bold">Catat sakit / izin</h2>
          <p class="text-xs muted">Isi dari surat wali murid. Semua hari sekolah dalam rentang otomatis ditandai di absensi. Bila siswa ternyata dipindai hadir, tanda itu otomatis diganti.</p>

          <label class="mt-3 block text-sm font-semibold" for="lf-s">Siswa</label>
          <select id="lf-s" v-model="lf.student" class="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100">
            <option value="" disabled class="bg-white text-slate-900 dark:bg-zinc-900 dark:text-zinc-100">Pilih siswa…</option>
            <option v-for="s in dayAll" :key="s.id" :value="s.id" class="bg-white text-slate-900 dark:bg-zinc-900 dark:text-zinc-100">{{ s.name }}</option>
          </select>

          <div class="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 text-sm font-semibold dark:bg-zinc-800">
            <button type="button" class="rounded-lg py-2" :class="lf.type === 'sakit' ? 'bg-sky-500/15 text-sky-700 shadow dark:text-sky-300' : 'muted'" @click="lf.type = 'sakit'">Sakit</button>
            <button type="button" class="rounded-lg py-2" :class="lf.type === 'izin' ? 'bg-violet-500/15 text-violet-700 shadow dark:text-violet-300' : 'muted'" @click="lf.type = 'izin'">Izin</button>
          </div>

          <div class="mt-3 grid grid-cols-2 gap-2">
            <div><label class="block text-xs font-semibold" for="lf-f">Mulai</label><input id="lf-f" v-model="lf.from" type="date" class="mt-1 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-zinc-700"></div>
            <div><label class="block text-xs font-semibold" for="lf-t">Sampai</label><input id="lf-t" v-model="lf.to" type="date" :min="lf.from" class="mt-1 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-zinc-700"></div>
          </div>
          <p class="mt-1 text-[11px] muted">{{ lfDays }} hari kalender (hanya hari sekolah yang ditandai, maksimal 31 hari).</p>

          <label class="mt-3 block text-sm font-semibold" for="lf-n">Catatan <span class="font-normal muted">(opsional)</span></label>
          <textarea id="lf-n" v-model="lf.note" rows="2" maxlength="500" placeholder="Contoh: demam berdarah, dirawat di RS" class="mt-1 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-zinc-700" />

          <label class="mt-3 block text-sm font-semibold" for="lf-l">Foto / PDF surat <span class="font-normal muted">(opsional, maks. 4 MB)</span></label>
          <input id="lf-l" ref="fileEl" type="file" accept="image/*,application/pdf" class="mt-1 w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-semibold dark:file:bg-zinc-800" @change="letter = ($event.target as HTMLInputElement).files?.[0] ?? null">

          <p v-if="lfErr" class="mt-3 text-sm text-rose-600 dark:text-rose-400">{{ lfErr }}</p>
          <p v-if="lfOk" class="mt-3 text-sm text-emerald-700 dark:text-emerald-300">{{ lfOk }}</p>
          <button class="btn btn-primary mt-4 w-full" :disabled="lfBusy" @click="saveLeave">{{ lfBusy ? 'Menyimpan…' : 'Simpan' }}</button>
        </section>

        <h2 class="mb-2 mt-5 font-bold">Riwayat sakit / izin kelas</h2>
        <Skeleton v-if="leaves.loading.value && !leaves.data.value" />
        <div v-else-if="leaves.error.value && !leaves.data.value" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ leaves.error.value }}</div>
        <div v-else-if="!(leaves.data.value ?? []).length" class="card p-5 text-center text-sm muted">Belum ada catatan sakit/izin per rentang tanggal.</div>
        <section v-else class="card divide-y divide-slate-100 dark:divide-zinc-800">
          <div v-for="l in leaves.data.value" :key="l.id" class="p-3">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="truncate font-semibold">{{ l.student.name }}</div>
                <div class="text-xs muted">{{ range(l) }}</div>
              </div>
              <div class="flex shrink-0 flex-col items-end gap-1">
                <span class="rounded-full px-2 py-0.5 text-[11px] font-semibold" :class="l.type === 'sakit' ? 'bg-sky-500/10 text-sky-700 dark:text-sky-300' : 'bg-violet-500/10 text-violet-700 dark:text-violet-300'">{{ l.type === 'sakit' ? 'Sakit' : 'Izin' }}</span>
                <span class="text-[11px] muted">{{ phaseText(l.phase) }}</span>
              </div>
            </div>
            <p v-if="l.note" class="mt-1 text-xs">{{ l.note }}</p>
            <div class="mt-2 flex gap-3 text-xs font-semibold">
              <button v-if="l.has_letter" class="text-amber-700 dark:text-amber-300" @click="openLetter(l.id)">Lihat surat</button>
              <button class="text-rose-600 dark:text-rose-400" @click="delTarget = l">Batalkan</button>
            </div>
          </div>
        </section>
      </template>
    </template>

    <ConfirmDialog :open="!!delTarget" title="Batalkan catatan ini?" :text="delTarget ? `Tanda ${delTarget.type} untuk ${delTarget.student.name} (${range(delTarget)}) dihapus. Hari yang tidak ada catatan hadir akan dihitung alpa.` : ''" confirm-label="Ya, batalkan" danger :busy="delBusy" @confirm="cancelLeave" @cancel="delTarget = null" />

    <Teleport to="body">
      <div v-if="preview" class="fixed inset-0 z-[80] flex flex-col bg-black/80 p-3" @click.self="closePreview">
        <button class="btn btn-ghost mb-2 self-end !bg-white/10 !text-white" @click="closePreview">Tutup</button>
        <iframe v-if="preview.pdf" :src="preview.url" class="min-h-0 flex-1 rounded-xl bg-white" title="Surat" />
        <img v-else :src="preview.url" alt="Surat" class="min-h-0 flex-1 rounded-xl object-contain">
      </div>
    </Teleport>
  </div>
</template>