<script setup lang="ts">
import type { UlasanOverview, UlasanPeriod, UlasanResult } from '~/types/ulasan'

useHead({ title: 'Hasil ulasan guru · GrisaKAD' })

const auth = useAuth()
const { can } = usePermissions()
const canAll = computed(() => can('reviews.view'))
const tab = ref<'saya' | 'semua'>('saya')
const periodId = ref<number | null>(null)
const picked = ref<string | null>(null)
const q = ref('')

const qs = () => (periodId.value ? `?period_id=${periodId.value}` : '')

const mine = useLoad(async () => (await auth.api<{ data: { periods: UlasanPeriod[]; result: UlasanResult | null; locked?: boolean; period?: UlasanPeriod } }>('id', `/api/v1/me/reviews/mine${qs()}`)).data)
const all = useLoad(async () => {
  if (!canAll.value) return null
  return (await auth.api<{ data: UlasanOverview }>('id', `/api/v1/me/reviews/overview${qs()}`)).data
})
const detail = useLoad(async () => {
  if (!picked.value) return null
  return (await auth.api<{ data: UlasanResult }>('id', `/api/v1/me/reviews/teacher/${picked.value}${qs()}`)).data
})

const periods = computed<UlasanPeriod[]>(() => mine.data.value?.periods ?? all.data.value?.periods ?? [])
watch(periodId, () => { picked.value = null; mine.load(); if (canAll.value) all.load() })
watch(picked, () => { if (picked.value) detail.load() })
watch(tab, () => { picked.value = null })

const shown = computed(() => {
  const s = q.value.trim().toLowerCase()
  return (all.data.value?.rows ?? []).filter((r) => !s || r.teacher.toLowerCase().includes(s))
})
const fmt = (n: number | null) => (n == null ? '-' : n.toFixed(1).replace('.', ','))
const bln = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const tgl = (ymd: string) => { const [y, m, d] = ymd.split('-').map(Number); return `${d} ${bln[m - 1]} ${y}` }
const stLabel = { soon: 'Belum dibuka', open: 'Sedang dibuka', closed: 'Selesai' } as const
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-xl font-bold">Hasil ulasan guru</h1>

    <div v-if="periods.length" class="flex flex-wrap items-center gap-2">
      <select v-model="periodId" class="rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-zinc-700">
        <option :value="null">Periode terbaru</option>
        <option v-for="p in periods" :key="p.id" :value="p.id">{{ p.title }} ({{ stLabel[p.status] }})</option>
      </select>
    </div>

    <div v-if="canAll" class="flex gap-1">
      <button class="btn !px-3 !py-1.5 text-sm" :class="tab === 'saya' ? 'btn-primary' : 'btn-ghost'" @click="tab = 'saya'">Hasil saya</button>
      <button class="btn !px-3 !py-1.5 text-sm" :class="tab === 'semua' ? 'btn-primary' : 'btn-ghost'" @click="tab = 'semua'">Semua guru</button>
    </div>

    <!-- Hasil saya -->
    <template v-if="tab === 'saya'">
      <Skeleton v-if="mine.loading.value && !mine.data.value" />
      <div v-else-if="mine.error.value" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ mine.error.value }}</div>
      <div v-else-if="!mine.data.value?.periods.length" class="card p-5 text-sm muted">Belum ada periode ulasan guru.</div>
      <div v-else-if="mine.data.value?.locked" class="card p-5 text-sm">Pengisian oleh siswa masih berjalan sampai <b>{{ tgl(mine.data.value.period!.closes_on) }}</b>. Hasil dapat dilihat setelah periode ditutup.</div>
      <UlasanDetail v-else-if="mine.data.value?.result" :result="mine.data.value.result" />
    </template>

    <!-- Semua guru -->
    <template v-else>
      <Skeleton v-if="all.loading.value && !all.data.value" />
      <div v-else-if="all.error.value" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ all.error.value }}</div>

      <template v-else-if="all.data.value && !picked">
        <section class="card p-5">
          <div class="text-xs uppercase tracking-wide muted">{{ all.data.value.period?.title }} · {{ stLabel[all.data.value.period?.status ?? 'closed'] }}</div>
          <div class="mt-1 text-sm"><b>{{ all.data.value.done }}</b> ulasan masuk dari <b>{{ all.data.value.expected }}</b> yang mungkin ({{ all.data.value.expected ? Math.round((all.data.value.done / all.data.value.expected) * 100) : 0 }}%)</div>
          <p class="mt-1 text-xs muted">Nilai guru ditampilkan setelah minimal {{ all.data.value.min }} ulasan.</p>
        </section>
        <input v-model="q" type="search" placeholder="Cari nama guru…" class="w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2.5 text-sm dark:border-zinc-700">
        <ul class="card divide-y divide-slate-100 dark:divide-zinc-800">
          <li v-for="r in shown" :key="r.teacher_id">
            <button class="flex w-full items-center gap-3 px-4 py-3 text-left" @click="picked = r.teacher_id">
              <div class="min-w-0 flex-1">
                <div class="truncate text-sm font-semibold">{{ r.teacher }}</div>
                <div class="text-xs muted">{{ r.n }} dari {{ r.expected }} ulasan</div>
              </div>
              <div v-if="r.avg != null" class="text-right"><div class="text-sm font-bold">{{ fmt(r.avg) }}</div><StarRating :model-value="r.avg" readonly :size="13" /></div>
              <span v-else class="text-xs muted">belum cukup</span>
              <span class="text-xs muted">›</span>
            </button>
          </li>
          <li v-if="!shown.length" class="px-4 py-6 text-center text-sm muted">Tidak ada data.</li>
        </ul>
      </template>

      <template v-else-if="picked">
        <button class="text-xs font-semibold text-amber-700 dark:text-amber-300" @click="picked = null">‹ Semua guru</button>
        <Skeleton v-if="detail.loading.value && !detail.data.value" />
        <div v-else-if="detail.error.value" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ detail.error.value }}</div>
        <UlasanDetail v-else-if="detail.data.value" :result="detail.data.value" />
      </template>
    </template>
  </div>
</template>