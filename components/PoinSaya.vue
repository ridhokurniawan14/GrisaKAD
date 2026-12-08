<script setup lang="ts">
import type { PoinMine } from '~/types/poin'

const auth = useAuth()
const { data, error, loading } = useLoad(async () => (await auth.api<{ data: PoinMine }>('id', '/api/v1/me/discipline/mine')).data)
const bln = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const fmt = (ymd: string) => { const [y, m, d] = ymd.slice(0, 10).split('-').map(Number); return `${d} ${bln[m - 1]} ${y}` }
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-xl font-bold">Poin saya</h1>
    <Skeleton v-if="loading && !data" />
    <div v-else-if="error && !data" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ error }}</div>
    <template v-else-if="data">
      <section class="card p-5 text-center">
        <div class="text-xs uppercase tracking-wide muted">Total poin pelanggaran</div>
        <div class="mt-1 text-5xl font-extrabold" :class="data.total > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'">{{ data.total }}</div>
        <p v-if="data.level" class="mt-2 inline-block rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">Tingkat {{ data.level }}</p>
        <p v-else-if="data.next" class="mt-2 text-xs muted">Batas {{ data.next.name }}: {{ data.next.min }} poin</p>
        <p v-if="!data.total" class="mt-2 text-sm text-emerald-700 dark:text-emerald-300">Bersih, pertahankan! 👍</p>
      </section>

      <section class="space-y-2">
        <h2 class="font-bold">Riwayat</h2>
        <p v-if="!data.records.length" class="card p-4 text-sm muted">Belum ada catatan.</p>
        <div v-for="(r, i) in data.records" :key="i" class="card flex items-start justify-between gap-3 p-4 text-sm">
          <div class="min-w-0"><div class="font-semibold">{{ r.type_name }}</div><div class="text-xs muted">{{ fmt(r.occurred_on) }}<template v-if="r.note"> · {{ r.note }}</template></div></div>
          <div class="shrink-0 text-lg font-extrabold" :class="r.kind === 'prestasi' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'">{{ r.kind === 'prestasi' ? '−' : '+' }}{{ r.points }}</div>
        </div>
      </section>

      <section v-if="data.letters.length" class="space-y-2">
        <h2 class="font-bold">Surat dari sekolah</h2>
        <div v-for="(l, i) in data.letters" :key="i" class="card p-4 text-sm"><b>{{ l.level_name }}</b> <span class="muted">· {{ fmt(l.issued_on) }}</span></div>
      </section>
    </template>
  </div>
</template>
