<script setup lang="ts">
useHead({ title: 'Pantauan jurnal · GrisaKAD' })

interface Row { teacher: string; expected: number; filled: number; missing: number; pct: number; list: { date: string; class: string; subject: string; jam: string }[] }
interface Rep { from: string; to: string; total: number; filled: number; days: number; rows: Row[] }

const auth = useAuth()
const { can } = usePermissions()
const days = ref(7)
const { data, error, loading, updatedAt, load } = useLoad(async () => {
  if (!can('journals.view')) throw new Error('Anda tidak punya hak akses ke halaman ini.')
  const to = new Date()
  const from = new Date(); from.setDate(to.getDate() - (days.value - 1))
  const f = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
  return (await auth.api<{ data: Rep }>('id', `/api/v1/me/journal/monitor?from=${f(from)}&to=${f(to)}`)).data
})
watch(days, () => load())

const bln = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const hari = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
const fmt = (ymd: string) => { const [y, m, d] = ymd.split('-').map(Number); return `${hari[new Date(y, m - 1, d).getDay()]}, ${d} ${bln[m - 1]}` }
const open = ref<string | null>(null)
const showAll = ref<Record<string, boolean>>({})
const q = ref('')
const onlyMissing = ref(false)
const filtered = computed(() => (data.value?.rows ?? []).filter((r) => (!onlyMissing.value || r.missing > 0) && (!q.value.trim() || r.teacher.toLowerCase().includes(q.value.trim().toLowerCase()))))
const pager = usePager(filtered, 10)
watch([q, onlyMissing, days], () => pager.reset())
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-xl font-bold">Pantauan jurnal guru</h1>
    <div class="flex gap-1">
      <button v-for="n in [7, 14, 30]" :key="n" class="btn !px-3 !py-1.5 text-sm" :class="days === n ? 'btn-primary' : 'btn-ghost'" @click="days = n">{{ n }} hari</button>
    </div>
    <LoadBar :loading="loading" :updated-at="updatedAt" @refresh="load()" />
    <Skeleton v-if="loading && !data" />
    <div v-else-if="error && !data" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ error }}</div>
    <div v-else-if="data && !data.total" class="card p-5 text-sm muted">Tidak ada pertemuan terjadwal pada rentang ini.</div>

    <template v-else-if="data">
      <div class="card grid grid-cols-3 gap-2 p-4 text-center">
        <div><div class="text-xl font-bold">{{ data.total }}</div><div class="text-xs muted">Seharusnya</div></div>
        <div><div class="text-xl font-bold text-emerald-600 dark:text-emerald-400">{{ data.filled }}</div><div class="text-xs muted">Terisi</div></div>
        <div><div class="text-xl font-bold text-rose-600 dark:text-rose-400">{{ data.total - data.filled }}</div><div class="text-xs muted">Belum</div></div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <input v-model="q" type="search" placeholder="Cari nama guru…" class="min-w-0 flex-1 rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-zinc-700">
        <label class="flex items-center gap-2 text-sm"><input v-model="onlyMissing" type="checkbox"> Belum lengkap saja</label>
      </div>
      <div v-if="!filtered.length" class="card p-5 text-sm muted">Tidak ada guru yang cocok.</div>

      <div v-for="r in pager.slice.value" :key="r.teacher" class="card overflow-hidden">
        <button class="flex w-full items-center gap-3 px-4 py-3 text-left" @click="open = open === r.teacher ? null : r.teacher">
          <span class="min-w-0 flex-1 truncate text-sm font-semibold">{{ r.teacher }}</span>
          <span class="text-xs muted">{{ r.filled }}/{{ r.expected }}</span>
          <span class="w-10 text-right text-sm font-bold" :class="r.missing ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'">{{ r.pct }}%</span>
        </button>
        <ul v-if="open === r.teacher" class="space-y-1 border-t border-slate-100 px-4 py-3 text-sm dark:border-zinc-800">
          <li v-for="(m, i) in (showAll[r.teacher] ? r.list : r.list.slice(0, 8))" :key="i">{{ fmt(m.date) }} · jam {{ m.jam }} · {{ m.class }} · {{ m.subject }}</li>
          <li v-if="!r.list.length" class="muted">Semua pertemuan terisi.</li>
          <li v-if="r.list.length > 8"><button class="text-xs font-semibold text-amber-700 dark:text-amber-300" @click="showAll[r.teacher] = !showAll[r.teacher]">{{ showAll[r.teacher] ? 'Ringkas' : `Lihat semua (${r.list.length})` }}</button></li>
        </ul>
      </div>
      <Pager v-model:page="pager.page.value" :pages="pager.pages.value" :total="pager.total.value" :size="pager.size" />
    </template>
  </div>
</template>