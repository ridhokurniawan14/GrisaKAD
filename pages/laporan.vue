<script setup lang="ts">
useHead({ title: 'Laporan absensi · GrisaKAD' })

interface Row { id: number; name: string; homeroom: string | null; count: number; hadir: number; terlambat: number; sakit: number; izin: number; alpa: number; pct: number }
interface Summary { from: string; to: string; school_days: number; classes: Row[] }

const auth = useAuth()
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const now = new Date()
const presets = [
  { k: 'today', l: 'Hari ini', r: () => [iso(now), iso(now)] },
  { k: '7', l: '7 hari', r: () => [iso(new Date(now.getTime() - 6 * 864e5)), iso(now)] },
  { k: 'bulan', l: 'Bulan ini', r: () => [iso(new Date(now.getFullYear(), now.getMonth(), 1)), iso(now)] },
  { k: 'lalu', l: 'Bulan lalu', r: () => [iso(new Date(now.getFullYear(), now.getMonth() - 1, 1)), iso(new Date(now.getFullYear(), now.getMonth(), 0))] },
  { k: 'smt', l: 'Semester ini', r: () => [iso(new Date(now.getFullYear(), now.getMonth() >= 6 ? 6 : 0, 1)), iso(now)] },
]
const preset = ref('bulan')
const from = ref(presets[2].r()[0])
const to = ref(presets[2].r()[1])
const choose = (k: string) => { preset.value = k; const [f, t] = presets.find((p) => p.k === k)!.r(); from.value = f; to.value = t }

const cls = ref('all')
const classes = ref<{ id: number; name: string }[]>([])
const officer = ref('')
const nip = ref('')
onMounted(async () => {
  try { const s = JSON.parse(localStorage.getItem('grisakad.officer') || '{}'); officer.value = s.officer || auth.me.value?.name || ''; nip.value = s.nip || '' } catch { officer.value = auth.me.value?.name || '' }
  try { classes.value = (await auth.api<{ data: { id: number; name: string }[] }>('id', '/api/v1/gate/classes')).data } catch { /* pilihan kelas tidak tersedia */ }
})

const sum = useLoad(async () => (await auth.api<{ data: Summary }>('id', `/api/v1/gate/summary?from=${from.value}&to=${to.value}`)).data)
watch([from, to], () => sum.load(true))
const tot = computed(() => {
  const l = sum.data.value?.classes ?? []
  const n = (k: 'count' | 'hadir' | 'terlambat' | 'sakit' | 'izin' | 'alpa') => l.reduce((a, c) => a + c[k], 0)
  const slots = (sum.data.value?.school_days ?? 0) * n('count')
  return { count: n('count'), hadir: n('hadir'), terlambat: n('terlambat'), sakit: n('sakit'), izin: n('izin'), alpa: n('alpa'), pct: slots ? Math.round(((n('hadir') + n('terlambat')) / slots) * 100) : 0 }
})

const busy = ref('')
const err = ref('')
async function makePdf(mode: 'download' | 'open') {
  err.value = ''
  busy.value = mode
  try {
    try { localStorage.setItem('grisakad.officer', JSON.stringify({ officer: officer.value, nip: nip.value })) } catch { /* abaikan */ }
    const qs = new URLSearchParams({ from: from.value, to: to.value, class: cls.value, officer: officer.value, nip: nip.value })
    const blob = await auth.api<Blob>('id', `/api/v1/gate/report?${qs}`, { responseType: 'blob' })
    const url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }))
    const name = `laporan-absensi-gerbang-${from.value}_${to.value}.pdf`
    let opened = false
    if (mode === 'open') opened = !!window.open(url, '_blank')
    if (!opened) { const a = document.createElement('a'); a.href = url; a.download = name; a.click() }
    setTimeout(() => URL.revokeObjectURL(url), 120_000)
  } catch (e: any) {
    const c = e?.status ?? e?.response?.status
    err.value = c === 422 ? 'Periode tidak valid.' : `Gagal membuat laporan${c ? ` (kode ${c})` : ' (tidak ada respons)'}. ${c === 404 ? 'Route /gate/report belum dipasang di GrisaID.' : c === 500 ? 'Periksa log GrisaID (storage/logs/laravel.log).' : 'Coba lagi.'}`
  } finally { busy.value = '' }
}

const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const fmt = (d: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d); return m ? `${Number(m[3])} ${bulan[Number(m[2]) - 1]} ${m[1]}` : d }
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-xl font-bold">Laporan absensi</h1>

    <section class="card space-y-3 p-4">
      <div class="flex gap-2 overflow-x-auto pb-1">
        <button v-for="p in presets" :key="p.k" class="whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold" :class="preset === p.k ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300' : 'border-slate-200 text-slate-600 dark:border-zinc-700 dark:text-zinc-300'" @click="choose(p.k)">{{ p.l }}</button>
      </div>
      <div class="flex items-center gap-2 text-xs">
        <input v-model="from" type="date" :max="to" class="rounded-lg border border-slate-200 bg-transparent px-2 py-1.5 dark:border-zinc-700" @change="preset = ''">
        <span class="muted">s/d</span>
        <input v-model="to" type="date" :min="from" :max="iso(now)" class="rounded-lg border border-slate-200 bg-transparent px-2 py-1.5 dark:border-zinc-700" @change="preset = ''">
      </div>
    </section>

    <Skeleton v-if="sum.loading.value && !sum.data.value" />
    <div v-else-if="sum.error.value && !sum.data.value" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ sum.error.value }}</div>
    <section v-else-if="sum.data.value" class="card p-5">
      <div class="flex items-baseline justify-between"><div class="text-xs uppercase tracking-wide muted">{{ fmt(sum.data.value.from) }} – {{ fmt(sum.data.value.to) }}</div><span class="text-xs muted">{{ sum.data.value.school_days }} hari sekolah</span></div>
      <div class="mt-2 text-3xl font-extrabold">{{ tot.pct }}<span class="text-lg">%</span> <span class="text-sm font-medium muted">rata-rata kehadiran</span></div>
      <div class="mt-3 grid grid-cols-5 gap-1 text-center text-sm">
        <div><div class="font-extrabold text-emerald-600 dark:text-emerald-400">{{ tot.hadir }}</div><div class="text-[11px] muted">Hadir</div></div>
        <div><div class="font-extrabold text-amber-600 dark:text-amber-400">{{ tot.terlambat }}</div><div class="text-[11px] muted">Telat</div></div>
        <div><div class="font-extrabold text-sky-600 dark:text-sky-400">{{ tot.sakit }}</div><div class="text-[11px] muted">Sakit</div></div>
        <div><div class="font-extrabold text-violet-600 dark:text-violet-400">{{ tot.izin }}</div><div class="text-[11px] muted">Izin</div></div>
        <div><div class="font-extrabold text-rose-600 dark:text-rose-400">{{ tot.alpa }}</div><div class="text-[11px] muted">Alpa</div></div>
      </div>
      <ul class="mt-4 divide-y divide-slate-100 text-sm dark:divide-zinc-800">
        <li v-for="c in sum.data.value.classes" :key="c.id" class="flex items-center justify-between gap-3 py-2">
          <span class="min-w-0"><span class="block truncate font-semibold">{{ c.name }}</span><span class="text-[11px] muted">H {{ c.hadir }} · T {{ c.terlambat }} · S {{ c.sakit }} · I {{ c.izin }} · A {{ c.alpa }}</span></span>
          <span class="shrink-0 font-bold">{{ c.pct }}%</span>
        </li>
      </ul>
    </section>

    <section class="card space-y-3 p-4">
      <h2 class="text-sm font-bold">Cetak laporan (PDF)</h2>
      <label class="block text-xs muted">Kelas
        <select v-model="cls" class="mt-1 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2.5 text-sm text-slate-900 dark:border-zinc-700 dark:text-zinc-100">
          <option value="all">Semua kelas (ringkasan + per kelas)</option>
          <option v-for="c in classes" :key="c.id" :value="String(c.id)">{{ c.name }}</option>
        </select>
      </label>
      <label class="block text-xs muted">Nama petugas (tanda tangan)
        <input v-model="officer" type="text" maxlength="120" class="mt-1 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2.5 text-sm text-slate-900 dark:border-zinc-700 dark:text-zinc-100">
      </label>
      <label class="block text-xs muted">NIP / keterangan (opsional)
        <input v-model="nip" type="text" maxlength="60" class="mt-1 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2.5 text-sm text-slate-900 dark:border-zinc-700 dark:text-zinc-100">
      </label>
      <p v-if="err" class="text-sm text-rose-600 dark:text-rose-400">{{ err }}</p>
      <div class="grid grid-cols-2 gap-2">
        <button class="btn btn-primary" :disabled="!!busy" @click="makePdf('download')">{{ busy === 'download' ? 'Membuat…' : 'Unduh PDF' }}</button>
        <button class="btn btn-ghost" :disabled="!!busy" @click="makePdf('open')">{{ busy === 'open' ? 'Membuat…' : 'Buka / cetak' }}</button>
      </div>
      <p class="text-[11px] muted">Berkop sekolah, per kelas, dengan tanda tangan petugas. Nama dan NIP diingat di perangkat ini.</p>
    </section>
  </div>
</template>
