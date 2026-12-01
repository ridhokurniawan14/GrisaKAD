<script setup lang="ts">
import type { PaymentRow } from '~/types'

const props = defineProps<{ path: string; embedded?: boolean }>()

const auth = useAuth()
const open = ref<number | null>(null)
const { data, error, loading, updatedAt, load } = useLoad(async () => (await auth.api<{ data: PaymentRow[] }>('pay', props.path)).data)

const pager = usePager(computed(() => data.value ?? []), 10)
watch(pager.page, () => { open.value = null })
defineExpose({ load })

const total = computed(() => (data.value ?? []).filter((p) => p.status === 'sah').reduce((a, p) => a + p.amount, 0))
const badge = (s: string) => s === 'sah' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' : s === 'ditolak' ? 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
const badgeText = (s: string) => s === 'sah' ? 'Berhasil' : s === 'ditolak' ? 'Ditolak' : 'Menunggu verifikasi'
</script>

<template>
  <div>
    <LoadBar v-if="!embedded" :loading="loading" :updated-at="updatedAt" @refresh="load()" />

    <Skeleton v-if="loading && !data" />
    <div v-else-if="error && !data" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ error }}</div>
    <div v-else-if="data && !data.length" class="card p-6 text-center text-sm muted">Belum ada pembayaran tercatat.</div>

    <template v-else-if="data">
      <div class="card mb-3 flex items-center justify-between p-4">
        <span class="text-sm muted">Total pembayaran sah</span>
        <span class="text-lg font-extrabold">{{ rp(total) }}</span>
      </div>

      <section class="card divide-y divide-slate-100 dark:divide-zinc-800">
        <div v-for="(p, i) in pager.slice.value" :key="p.ref ?? (p.receipt_no ?? 'x') + i">
          <button class="flex w-full items-center justify-between gap-3 p-4 text-left transition hover:bg-slate-50 dark:hover:bg-zinc-800/60" :aria-expanded="open === i" @click="open = open === i ? null : i">
            <div class="min-w-0">
              <div class="font-semibold">{{ tanggal(p.paid_at) }}</div>
              <div class="truncate text-xs muted">{{ p.receipt_no ?? 'Belum ada nomor kwitansi' }} · {{ p.method_label }}</div>
            </div>
            <div class="shrink-0 text-right">
              <div class="font-bold">{{ rp(p.amount) }}</div>
              <span class="mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold"
                :class="badge(p.status)">
                {{ badgeText(p.status) }}
              </span>
            </div>
          </button>
          <ul v-if="open === i" class="space-y-1 bg-slate-50 px-4 py-3 text-sm dark:bg-zinc-950/40">
            <li v-for="(it, k) in p.items" :key="k" class="flex justify-between gap-3">
              <span class="muted">{{ it.label }}</span><span class="font-medium">{{ rp(it.amount) }}</span>
            </li>
            <li v-if="p.status === 'ditolak'" class="text-rose-700 dark:text-rose-300">Alasan penolakan: {{ p.reason || 'tidak dicantumkan' }}. Hubungi bendahara bila perlu.</li>
            <li v-else-if="!p.items.length" class="muted">Rincian belum tersedia.</li>
            <li v-if="p.academic_year" class="pt-1 text-xs muted">Tahun ajaran {{ p.academic_year }}</li>
          </ul>
        </div>
      </section>
      <Pager v-model:page="pager.page.value" :pages="pager.pages.value" :total="pager.total.value" :size="pager.size" />
    </template>
  </div>
</template>