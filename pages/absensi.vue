<script setup lang="ts">
useHead({ title: 'Absensi kelas · GrisaKAD' })

interface Recap { from: string; to: string; school_days: number; students: { id: string; name: string; nisn: string | null; hadir: number; terlambat: number; sakit: number; izin: number; alpa: number }[] }
interface Day { date: string; students: { id: string; name: string; nisn: string | null; status: string | null; method: string | null; time: string | null }[] }

const auth = useAuth()
const classes = computed(() => auth.me.value?.classrooms ?? [])
const picked = ref(0)
const classId = computed(() => classes.value[picked.value]?.id ?? '')
const tab = ref<'rekap' | 'harian'>('rekap')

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

      <div class="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 text-sm font-semibold dark:bg-zinc-800">
        <button class="rounded-lg py-2" :class="tab === 'rekap' ? 'bg-white shadow dark:bg-zinc-900' : 'muted'" @click="tab = 'rekap'">Rekap</button>
        <button class="rounded-lg py-2" :class="tab === 'harian' ? 'bg-white shadow dark:bg-zinc-900' : 'muted'" @click="tab = 'harian'">Harian &amp; izin</button>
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
            <p class="mt-3 text-[11px] muted">Hari sekolah = hari yang ada pemindaian gerbang. Alpa = hari sekolah tanpa catatan hadir/sakit/izin. Tandai sakit/izin di tab “Harian &amp; izin”.</p>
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
      <template v-else>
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
    </template>
  </div>
</template>
