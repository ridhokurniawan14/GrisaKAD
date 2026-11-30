<script setup lang="ts">
import type { BillStatus, ClassBills } from '~/types'

useHead({ title: 'Tagihan kelas · GrisaKAD' })

const auth = useAuth()
const { data, error, loading, updatedAt, load } = useLoad(async () => (await auth.api<{ data: ClassBills[] }>('pay', '/api/v1/me/classes')).data)

const wa = useWhatsApp()
onMounted(() => wa.reload())
const waOf = (s: { student: { id: string; name: string; nisn: string | null; class: string | null }; total: { remaining: number }; owed?: { label: string; remaining: number }[]; last_paid_at?: string | null }) => {
  const c = wa.find(s.student.id, s.student.nisn)
  return { c, href: wa.link(c, s.student, s.total.remaining, s.owed, s.last_paid_at), label: wa.label(c) }
}

const sheetBusy = ref(false)
const sheetErr = ref('')
async function downloadSheet() {
  if (!cls.value) return
  sheetErr.value = ''
  sheetBusy.value = true
  try {
    const blob = await auth.api<Blob>('pay', `/api/v1/classes/${encodeURIComponent(cls.value.class.id)}/bill-sheet`, { responseType: 'blob' })
    const url = URL.createObjectURL(new Blob([blob], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `lembar-tagihan-${cls.value.class.name.replace(/\s+/g, '-').toLowerCase()}.xlsx`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  } catch (e: any) {
    const c = e?.status ?? e?.response?.status
    sheetErr.value = `Gagal membuat file${c ? ` (kode ${c})` : ''}. ${c === 404 ? 'Route bill-sheet belum dipasang di GrisaPay.' : 'Coba lagi.'}`
  } finally { sheetBusy.value = false }
}

const picked = ref(0)
const q = ref('')
const filter = ref<'semua' | BillStatus>('semua')

const cls = computed(() => data.value?.[picked.value] ?? null)

const counts = computed(() => {
  const c = { lunas: 0, sebagian: 0, belum: 0, tidak_ada_tagihan: 0 } as Record<string, number>
  cls.value?.students.forEach((s) => { c[s.status] = (c[s.status] ?? 0) + 1 })
  return c
})

const sum = computed(() => (cls.value?.students ?? []).reduce((a, s) => ({
  net: a.net + s.total.bill - s.total.discount, paid: a.paid + s.total.paid, remaining: a.remaining + s.total.remaining,
}), { net: 0, paid: 0, remaining: 0 }))

const rows = computed(() => {
  const term = q.value.trim().toLowerCase()
  return (cls.value?.students ?? []).filter((s) =>
    (filter.value === 'semua' || s.status === filter.value)
    && (!term || s.student.name.toLowerCase().includes(term) || (s.student.nisn ?? '').includes(term)))
})

const pager = usePager(rows, 15)
watch([q, filter, picked], () => pager.reset())

const chips: { key: 'semua' | BillStatus; label: string }[] = [
  { key: 'semua', label: 'Semua' }, { key: 'belum', label: 'Belum bayar' }, { key: 'sebagian', label: 'Sebagian' }, { key: 'lunas', label: 'Lunas' },
]
const countOf = (k: string) => (k === 'semua' ? cls.value?.students.length ?? 0 : counts.value[k] ?? 0)
</script>

<template>
  <div>
    <h1 class="mb-1 text-xl font-bold">Tagihan kelas</h1>
    <LoadBar :loading="loading" :updated-at="updatedAt" @refresh="load()" />

    <Skeleton v-if="loading && !data" />
    <div v-else-if="error && !data" class="card p-5 text-sm">
      <p class="text-rose-600 dark:text-rose-400">{{ error }}</p>
      <p v-if="error.includes('tidak ditemukan') || error.includes('bukan')" class="mt-1 muted">Akun ini belum ditetapkan sebagai wali kelas pada tahun ajaran aktif. Hubungi admin.</p>
    </div>
    <div v-else-if="data && !data.length" class="card p-5 text-sm muted">Belum ada kelas yang Anda walikan pada tahun ajaran aktif.</div>

    <template v-else-if="cls">
      <div v-if="data!.length > 1" class="mb-3 flex gap-2 overflow-x-auto">
        <button v-for="(c, i) in data" :key="c.class.id" class="btn btn-ghost whitespace-nowrap" :class="{ '!border-amber-500 !text-amber-700 dark:!text-amber-300': i === picked }" @click="picked = i">{{ c.class.name }}</button>
      </div>

      <section class="card p-5">
        <div class="flex items-baseline justify-between gap-2">
          <h2 class="text-lg font-bold">{{ cls.class.name }}</h2>
          <span class="text-xs muted">TA {{ cls.academic_year.code }} · {{ cls.students.length }} siswa</span>
        </div>
        <div class="mt-3 grid grid-cols-3 gap-3 text-center">
          <div><div class="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">{{ counts.lunas }}</div><div class="text-xs muted">Lunas</div></div>
          <div><div class="text-xl font-extrabold text-amber-600 dark:text-amber-400">{{ counts.sebagian }}</div><div class="text-xs muted">Sebagian</div></div>
          <div><div class="text-xl font-extrabold text-rose-600 dark:text-rose-400">{{ counts.belum }}</div><div class="text-xs muted">Belum bayar</div></div>
        </div>
        <div class="mt-4 flex justify-between border-t border-slate-100 pt-3 text-sm dark:border-zinc-800">
          <span class="muted">Terbayar {{ rp(sum.paid) }}</span>
          <span class="font-semibold">Sisa {{ rp(sum.remaining) }}</span>
        </div>
        <button class="btn btn-ghost mt-3 w-full" :disabled="sheetBusy" @click="downloadSheet">{{ sheetBusy ? 'Membuat file…' : 'Unduh lembar tagihan (Excel)' }}</button>
        <p v-if="sheetErr" class="mt-2 text-xs text-rose-600 dark:text-rose-400">{{ sheetErr }}</p>
      </section>

      <div class="relative mt-4">
        <Icon name="search" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input v-model="q" type="search" placeholder="Cari nama atau NISN" class="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none focus:border-amber-500 dark:border-zinc-700 dark:bg-zinc-900">
      </div>

      <div class="mt-3 flex gap-2 overflow-x-auto pb-1">
        <button v-for="c in chips" :key="c.key" class="whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold"
          :class="filter === c.key ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300' : 'border-slate-200 text-slate-600 dark:border-zinc-700 dark:text-zinc-300'"
          @click="filter = c.key">
          {{ c.label }} ({{ countOf(c.key) }})
        </button>
      </div>

      <section class="card mt-3 divide-y divide-slate-100 dark:divide-zinc-800">
        <div v-for="s in pager.slice.value" :key="s.student.id" class="flex items-center gap-2 p-2 pr-3 transition hover:bg-slate-50 dark:hover:bg-zinc-800/60">
          <NuxtLink :to="`/siswa/${s.student.id}`" class="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl p-2">
            <div class="min-w-0">
              <div class="truncate font-semibold">{{ s.student.name }}</div>
              <div class="text-xs muted">{{ s.student.nisn ?? '-' }}</div>
            </div>
            <div class="shrink-0 text-right">
              <div class="text-sm font-bold">{{ s.total.remaining > 0 ? rp(s.total.remaining) : '—' }}</div>
              <StatusBadge :status="s.status" class="mt-1" />
            </div>
          </NuxtLink>
          <template v-if="s.total.remaining > 0">
            <a v-if="waOf(s).href" :href="waOf(s).href!" target="_blank" rel="noopener" class="flex shrink-0 flex-col items-center rounded-xl bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300" :title="waOf(s).label">
              <Icon name="chat" /> {{ waOf(s).label.replace('WA ', '') }}
            </a>
            <span v-else class="shrink-0 rounded-xl px-2 py-1.5 text-[11px] muted">Tanpa nomor</span>
          </template>
        </div>
        <div v-if="!rows.length" class="p-5 text-center text-sm muted">Tidak ada siswa yang cocok.</div>
      </section>
      <Pager v-model:page="pager.page.value" :pages="pager.pages.value" :total="pager.total.value" :size="pager.size" />
    </template>
  </div>
</template>
