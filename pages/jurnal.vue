<script setup lang="ts">
import type { JurnalBlock, JurnalData, JurnalHistory } from '~/types/jurnal'

useHead({ title: 'Jurnal · GrisaKAD' })

const auth = useAuth()
const tab = ref<'isi' | 'riwayat' | 'rekap' | 'cetak'>('isi')
const date = ref('')
const q = computed(() => (date.value ? `?date=${date.value}` : ''))

const { data, error, loading, updatedAt, load } = useLoad(async () => {
  const r = (await auth.api<{ data: JurnalData }>('id', `/api/v1/me/journal${q.value}`)).data
  if (!date.value) date.value = r.date
  return r
})
const exempt = computed(() => ((data.value as any)?.exempt ?? []) as { class: string; subject: string; reason: string }[])
const hist = useLoad(async () => (await auth.api<{ data: JurnalHistory[] }>('id', '/api/v1/me/journal/history')).data)

const bln = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const hari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', "Jum'at", 'Sabtu']
const fmt = (ymd: string) => { const [y, m, d] = ymd.split('-').map(Number); return `${hari[new Date(y, m - 1, d).getDay()]}, ${d} ${bln[m - 1]} ${y}` }
const shift = (n: number) => {
  const [y, m, d] = date.value.split('-').map(Number)
  const t = new Date(y, m - 1, d + n)
  const s = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
  const todayStr = (() => { const x = new Date(); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}` })()
  if (s > todayStr || (data.value && s < data.value.min_date)) return
  date.value = s
  load()
}

// ── formulir ──
const cur = ref<JurnalBlock | null>(null)
const topic = ref('')
const notes = ref('')
const marks = ref<Record<string, { status: 'sakit' | 'izin' | 'alpa'; note: string }>>({})
const busy = ref(false)
const err = ref('')
const search = ref('')

const roster = computed(() => (cur.value && data.value ? data.value.rosters[String(cur.value.classroom_id)] ?? [] : []))
const shown = computed(() => roster.value.filter((s) => !search.value || s.name.toLowerCase().includes(search.value.toLowerCase())))
const count = computed(() => Object.keys(marks.value).length)

function open(b: JurnalBlock) {
  cur.value = b
  err.value = ''
  search.value = ''
  topic.value = b.journal?.topic ?? ''
  notes.value = b.journal?.notes ?? ''
  const m: typeof marks.value = {}
  if (b.journal) b.journal.absences.forEach((a) => { if (a.uuid) m[a.uuid] = { status: a.status, note: a.note ?? '' } })
  else (data.value?.rosters[String(b.classroom_id)] ?? []).forEach((s) => { if (s.gate) m[s.uuid] = { status: s.gate, note: '' } })
  marks.value = m
}
const setMark = (uuid: string, st: 'sakit' | 'izin' | 'alpa') => {
  if (marks.value[uuid]?.status === st) delete marks.value[uuid]
  else marks.value[uuid] = { status: st, note: marks.value[uuid]?.note ?? '' }
}

async function save() {
  if (!cur.value || !data.value) return
  if (!topic.value.trim()) { err.value = 'Materi/kegiatan wajib diisi.'; return }
  busy.value = true
  err.value = ''
  try {
    await auth.api('id', '/api/v1/me/journal', { method: 'POST', body: {
      date: data.value.date, classroom_id: cur.value.classroom_id, subject_id: cur.value.subject_id, jam_from: cur.value.jam_from,
      topic: topic.value.trim(), notes: notes.value.trim() || null,
      absences: Object.entries(marks.value).map(([uuid, m]) => ({ uuid, status: m.status, note: m.note.trim() || null })),
    } })
    cur.value = null
    await Promise.all([load(true), hist.load(true)])
  } catch (e) { err.value = errorText(e) } finally { busy.value = false }
}

const stLabel = { sakit: 'S', izin: 'I', alpa: 'A' } as const
const stColor = { sakit: 'bg-amber-500 text-white', izin: 'bg-sky-500 text-white', alpa: 'bg-rose-600 text-white' } as const
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-xl font-bold">Jurnal mengajar</h1>

    <div class="flex flex-wrap gap-1">
      <button class="btn !px-3 !py-1.5 text-sm" :class="tab === 'isi' ? 'btn-primary' : 'btn-ghost'" @click="tab = 'isi'">Isi jurnal</button>
      <button class="btn !px-3 !py-1.5 text-sm" :class="tab === 'riwayat' ? 'btn-primary' : 'btn-ghost'" @click="tab = 'riwayat'">Riwayat</button>
      <button class="btn !px-3 !py-1.5 text-sm" :class="tab === 'rekap' ? 'btn-primary' : 'btn-ghost'" @click="tab = 'rekap'">Rekap siswa</button>
      <button class="btn !px-3 !py-1.5 text-sm" :class="tab === 'cetak' ? 'btn-primary' : 'btn-ghost'" @click="tab = 'cetak'">Cetak PDF</button>
    </div>

    <template v-if="tab === 'isi'">
      <div class="flex items-center justify-between gap-2">
        <button class="btn btn-ghost !px-3" :disabled="!data || date <= data.min_date" @click="shift(-1)">‹</button>
        <div class="text-center text-sm font-semibold">{{ date ? fmt(date) : '…' }}</div>
        <button class="btn btn-ghost !px-3" @click="shift(1)">›</button>
      </div>
      <LoadBar :loading="loading" :updated-at="updatedAt" @refresh="load()" />
      <div v-if="exempt.length" class="card border-2 !border-sky-400 p-4 text-sm">
        <b>Tidak perlu mengisi jurnal:</b>
        <span v-for="(x, i) in exempt" :key="i" class="block">{{ x.class }} · {{ x.subject }} — {{ x.reason }}</span>
      </div>
      <Skeleton v-if="loading && !data" />
      <div v-else-if="error && !data" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ error }}</div>
      <div v-else-if="data?.holiday" class="card p-5 text-sm"><b>Libur:</b> {{ data.holiday }}</div>
      <div v-else-if="data && !data.blocks.length" class="card p-5 text-sm muted">Tidak ada jadwal mengajar pada tanggal ini.</div>

      <button v-for="b in data?.blocks ?? []" :key="b.classroom_id + '-' + b.jam_from" class="card flex w-full gap-3 px-4 py-3 text-left" :class="b.journal ? '' : 'border-2 !border-sky-400'" @click="open(b)">
        <div class="w-14 shrink-0 text-center">
          <div class="text-lg font-bold leading-none">{{ b.jam_from }}<template v-if="b.jam_to !== b.jam_from">–{{ b.jam_to }}</template></div>
          <div class="mt-1 text-[10px] muted">jam ke</div>
        </div>
        <div class="min-w-0 flex-1">
          <div class="break-words text-sm font-bold">{{ b.subject }} · {{ b.class }}</div>
          <div class="text-xs muted">{{ b.start }}–{{ b.end }}</div>
          <p v-if="b.journal" class="mt-1 break-words text-sm"><span class="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">Terisi</span> {{ b.journal.topic }}
            <span v-if="b.journal.absences.length" class="muted">· {{ b.journal.absences.length }} tidak hadir</span></p>
          <p v-else class="mt-1 text-sm font-semibold text-sky-700 dark:text-sky-300">Belum diisi — ketuk untuk mengisi</p>
        </div>
      </button>
    </template>

    <template v-else-if="tab === 'riwayat'">
      <Skeleton v-if="hist.loading.value && !hist.data.value" />
      <div v-else-if="hist.data.value && !hist.data.value.length" class="card p-5 text-sm muted">Belum ada jurnal.</div>
      <div v-for="h in hist.data.value ?? []" :key="h.id" class="card px-4 py-3">
        <div class="text-xs muted">{{ fmt(h.date) }} · jam {{ h.jam }}</div>
        <div class="text-sm font-bold">{{ h.subject }} · {{ h.class }}</div>
        <p class="break-words text-sm">{{ h.topic }}</p>
        <p v-if="h.absent" class="text-xs muted">{{ h.absent }} siswa tidak hadir</p>
      </div>
    </template>
    <JurnalRekap v-else-if="tab === 'rekap'" />
    <JurnalCetak v-else-if="tab === 'cetak'" />

    <!-- formulir -->
    <div v-if="cur" class="fixed inset-0 z-40 flex items-end justify-center bg-black/50 sm:items-center" @click.self="cur = null">
      <div class="card max-h-[92vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-b-none p-5 sm:rounded-b-2xl">
        <div>
          <h2 class="text-base font-bold">{{ cur.subject }} · {{ cur.class }}</h2>
          <p class="text-xs muted">{{ fmt(data!.date) }} · jam {{ cur.jam_from }}<template v-if="cur.jam_to !== cur.jam_from">–{{ cur.jam_to }}</template> ({{ cur.start }}–{{ cur.end }})</p>
        </div>
        <label class="block text-sm font-semibold">Materi / kegiatan
          <textarea v-model="topic" rows="2" maxlength="500" class="mt-1 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2.5 dark:border-zinc-700" placeholder="Mis. Persamaan linear satu variabel" />
        </label>
        <label class="block text-sm font-semibold">Catatan (opsional)
          <textarea v-model="notes" rows="2" maxlength="2000" class="mt-1 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2.5 dark:border-zinc-700" />
        </label>

        <div>
          <div class="mb-1 flex items-center justify-between text-sm font-semibold"><span>Siswa tidak hadir</span><span class="text-xs muted">{{ count }} dipilih · sisanya hadir</span></div>
          <input v-model="search" class="mb-2 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2.5 dark:border-zinc-700" placeholder="Cari nama siswa…">
          <ul class="max-h-64 divide-y divide-slate-200 overflow-y-auto rounded-xl border border-slate-200 dark:divide-zinc-800 dark:border-zinc-800">
            <li v-for="s in shown" :key="s.uuid" class="flex items-center gap-2 px-3 py-2">
              <span class="min-w-0 flex-1 truncate text-sm">{{ s.name }}</span>
              <button v-for="st in (['sakit', 'izin', 'alpa'] as const)" :key="st" type="button" class="h-8 w-8 shrink-0 rounded-lg border text-xs font-bold"
                :class="marks[s.uuid]?.status === st ? stColor[st] + ' border-transparent' : 'border-slate-300 dark:border-zinc-700'" @click="setMark(s.uuid, st)">{{ stLabel[st] }}</button>
            </li>
          </ul>
          <p class="mt-1 text-xs muted">S = sakit · I = izin · A = alpa. Ketuk lagi untuk membatalkan.</p>
        </div>

        <p v-if="err" class="text-sm text-rose-600 dark:text-rose-400">{{ err }}</p>
        <div class="flex gap-2">
          <button class="btn btn-primary flex-1" :disabled="busy" @click="save">{{ busy ? 'Menyimpan…' : 'Simpan jurnal' }}</button>
          <button class="btn btn-ghost" :disabled="busy" @click="cur = null">Batal</button>
        </div>
      </div>
    </div>

  </div>
</template>