<script setup lang="ts">
interface Detail { date: string; jam: string; status: 'sakit' | 'izin' | 'alpa'; note: string | null; subject: string | null }
interface Stu { name: string; nisn: string | null; sakit: number; izin: number; alpa: number; total: number; details: Detail[] }
interface Grp { class_id: number; class: string; subject: string; meetings: number; totals: { sakit: number; izin: number; alpa: number }; students: Stu[] }

const auth = useAuth()
const { data, error, loading, updatedAt, load } = useLoad(async () => (await auth.api<{ data: { semester: string | null; groups: Grp[] } }>('id', '/api/v1/me/journal/recap')).data)

const busy = ref(false)
const err = ref('')
async function pdf() {
  busy.value = true
  err.value = ''
  try {
    const blob = await auth.api<Blob>('id', '/api/v1/me/journal/recap/pdf', { responseType: 'blob' })
    window.open(URL.createObjectURL(new Blob([blob], { type: 'application/pdf' })), '_blank')
  } catch { err.value = 'Belum ada jurnal pada semester ini.' } finally { busy.value = false }
}

const open = ref<string | null>(null)
const shut = ref<Record<string, boolean>>({})
const gk = (g: Grp) => `${g.class_id}|${g.subject}`
const isOpen = (g: Grp) => !!shut.value[gk(g)]
const toggle = (g: Grp) => { shut.value[gk(g)] = !shut.value[gk(g)] }
const bln = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const hari = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
const fmt = (ymd: string) => { const [y, m, d] = ymd.split('-').map(Number); return `${hari[new Date(y, m - 1, d).getDay()]}, ${d} ${bln[m - 1]} ${y}` }
const code = { sakit: 'S', izin: 'I', alpa: 'A' } as const
const color = { sakit: 'bg-amber-500', izin: 'bg-sky-500', alpa: 'bg-rose-600' } as const
</script>

<template>
  <div class="space-y-3">
    <p class="text-sm muted">Rekap kumulatif <b>satu semester</b>{{ data?.semester ? ` (${data.semester})` : '' }}: seluruh pertemuan dari awal semester sampai hari ini, dari jurnal yang Anda isi. Ketuk kelas untuk membuka, lalu ketuk nama siswa untuk melihat tanggalnya.</p>
    <LoadBar :loading="loading" :updated-at="updatedAt" @refresh="load()" />
    <div v-if="data?.groups.length" class="flex items-center gap-3">
      <button class="btn btn-primary !py-2 text-sm" :disabled="busy" @click="pdf">{{ busy ? 'Menyiapkan PDF…' : 'Unduh rekap (PDF)' }}</button>
      <span v-if="err" class="text-sm text-rose-600 dark:text-rose-400">{{ err }}</span>
    </div>
    <Skeleton v-if="loading && !data" />
    <div v-else-if="error && !data" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ error }}</div>
    <div v-else-if="!data?.groups.length" class="card p-5 text-sm muted">Belum ada jurnal yang diisi pada semester ini.</div>

    <section v-for="g in data?.groups" :key="g.class_id + g.subject" class="card overflow-hidden">
      <button class="flex w-full items-center gap-3 px-4 py-3 text-left" :class="isOpen(g) ? 'border-b border-slate-100 dark:border-zinc-800' : ''" @click="toggle(g)">
        <div class="min-w-0 flex-1">
          <div class="truncate text-sm font-bold">{{ g.class }} · {{ g.subject }}</div>
          <div class="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs muted">
            <span>{{ g.meetings }} pertemuan</span>
            <span class="font-semibold text-amber-600 dark:text-amber-400">S {{ g.totals.sakit }}</span>
            <span class="font-semibold text-sky-600 dark:text-sky-400">I {{ g.totals.izin }}</span>
            <span class="font-semibold text-rose-600 dark:text-rose-400">A {{ g.totals.alpa }}</span>
          </div>
        </div>
        <span class="text-xs muted">{{ isOpen(g) ? '▲' : '▼' }}</span>
      </button>
      <template v-if="isOpen(g)"><ul v-if="g.students.length" class="divide-y divide-slate-100 dark:divide-zinc-800">
        <li v-for="s in g.students" :key="s.name + (s.nisn ?? '')">
          <button class="flex w-full items-center gap-2 px-4 py-2.5 text-left" @click="open = open === g.class_id + g.subject + s.name ? null : g.class_id + g.subject + s.name">
            <span class="min-w-0 flex-1 truncate text-sm font-medium">{{ s.name }}</span>
            <span class="text-xs font-semibold text-amber-600 dark:text-amber-400">S {{ s.sakit }}</span>
            <span class="text-xs font-semibold text-sky-600 dark:text-sky-400">I {{ s.izin }}</span>
            <span class="text-xs font-bold text-rose-600 dark:text-rose-400">A {{ s.alpa }}</span>
          </button>
          <ul v-if="open === g.class_id + g.subject + s.name" class="space-y-1 bg-slate-50 px-4 py-2 text-xs dark:bg-zinc-800/50">
            <li v-for="(d, i) in s.details" :key="i" class="flex items-center gap-2">
              <span class="grid h-5 w-5 shrink-0 place-items-center rounded text-[10px] font-bold text-white" :class="color[d.status]">{{ code[d.status] }}</span>
              <span>{{ fmt(d.date) }} · jam {{ d.jam }}<span v-if="d.note" class="muted"> · {{ d.note }}</span></span>
            </li>
          </ul>
        </li>
      </ul>
      <p v-else class="px-4 py-3 text-sm muted">Tidak ada siswa yang sakit, izin, atau alpa.</p></template>
    </section>
  </div>
</template>