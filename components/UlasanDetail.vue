<script setup lang="ts">
import type { UlasanResult } from '~/types/ulasan'

const props = defineProps<{ result: UlasanResult }>()
const fmt = (n: number | null) => (n == null ? '-' : n.toFixed(1).replace('.', ','))
const cpager = usePager(computed(() => props.result.comments), 5)
const maxDist = computed(() => Math.max(1, ...Object.values(props.result.dist ?? { 1: 0 })))
</script>

<template>
  <div class="space-y-4">
    <section class="card p-5 text-center">
      <div class="text-sm font-semibold">{{ result.teacher.name }}</div>
      <template v-if="result.enough">
        <div class="mt-2 text-5xl font-extrabold">{{ fmt(result.avg) }}</div>
        <StarRating :model-value="result.avg ?? 0" readonly :size="30" />
        <div class="mt-1 text-xs muted">dari {{ result.n }} ulasan</div>
      </template>
      <p v-else class="mt-2 text-sm muted">Ulasan baru {{ result.n }}. Hasil ditampilkan setelah minimal {{ result.min }} ulasan agar tetap anonim.</p>
    </section>

    <template v-if="result.enough">
      <section class="card space-y-1.5 p-5">
        <div class="mb-1 text-xs uppercase tracking-wide muted">Sebaran bintang</div>
        <div v-for="s in [5, 4, 3, 2, 1]" :key="s" class="flex items-center gap-2 text-xs">
          <span class="w-6 text-right font-semibold">{{ s }}★</span>
          <div class="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800"><div class="h-full rounded-full bg-amber-400" :style="{ width: ((result.dist?.[s] ?? 0) / maxDist) * 100 + '%' }" /></div>
          <span class="w-8 text-right muted">{{ result.dist?.[s] ?? 0 }}</span>
        </div>
      </section>

      <section class="card divide-y divide-slate-100 dark:divide-zinc-800">
        <div class="px-5 py-3 text-xs uppercase tracking-wide muted">Per pertanyaan</div>
        <div v-for="q in result.questions" :key="q.id" class="flex items-center gap-3 px-5 py-3">
          <p class="min-w-0 flex-1 text-sm">{{ q.text }}</p>
          <div class="shrink-0 text-right"><div class="text-sm font-bold">{{ fmt(q.avg) }}</div><StarRating :model-value="q.avg" readonly :size="14" /></div>
        </div>
      </section>

      <section v-if="result.groups.length > 1" class="card divide-y divide-slate-100 dark:divide-zinc-800">
        <div class="px-5 py-3 text-xs uppercase tracking-wide muted">Per kelas</div>
        <div v-for="g in result.groups" :key="g.class + g.subject" class="flex items-center gap-3 px-5 py-3 text-sm">
          <div class="min-w-0 flex-1"><div class="truncate font-semibold">{{ g.class }}</div><div class="truncate text-xs muted">{{ g.subject }} · {{ g.n }} ulasan</div></div>
          <div v-if="g.avg != null" class="font-bold">{{ fmt(g.avg) }} <span class="text-amber-400">★</span></div>
          <div v-else class="text-xs muted">belum cukup</div>
        </div>
      </section>

      <section v-if="result.comments.length" class="card p-5">
        <div class="mb-2 text-xs uppercase tracking-wide muted">Saran & komentar ({{ result.comments.length }})</div>
        <ul class="space-y-2">
          <li v-for="(c, i) in cpager.slice.value" :key="i" class="rounded-xl bg-slate-50 p-3 text-sm dark:bg-zinc-800/60">{{ c }}</li>
        </ul>
        <Pager v-model:page="cpager.page.value" :pages="cpager.pages.value" :total="cpager.total.value" :size="cpager.size" class="mt-3" />
        <p class="mt-2 text-xs muted">Urutan komentar diacak.</p>
      </section>
    </template>
  </div>
</template>
