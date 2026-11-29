<script setup lang="ts">
const props = defineProps<{ page: number; pages: number; total: number; size: number }>()
const emit = defineEmits<{ (e: 'update:page', v: number): void }>()
const from = computed(() => (props.total ? (props.page - 1) * props.size + 1 : 0))
const to = computed(() => Math.min(props.total, props.page * props.size))
const nums = computed(() => {
  const out: number[] = []
  for (let i = 1; i <= props.pages; i++) if (i === 1 || i === props.pages || Math.abs(i - props.page) <= 1) out.push(i)
  return out
})
const go = (n: number) => emit('update:page', n)
</script>

<template>
  <div v-if="pages > 1" class="my-3 flex flex-wrap items-center justify-between gap-2 text-sm">
    <span class="text-xs muted">Menampilkan {{ from }}–{{ to }} dari {{ total }}</span>
    <div class="flex items-center gap-1">
      <button class="btn btn-ghost !px-3 !py-1.5" :disabled="page <= 1" aria-label="Sebelumnya" @click="go(page - 1)">‹</button>
      <template v-for="(n, i) in nums" :key="n">
        <span v-if="i > 0 && n - nums[i - 1] > 1" class="px-1 muted">…</span>
        <button class="min-w-9 rounded-lg border px-2.5 py-1.5 text-xs font-semibold" :class="n === page ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300' : 'border-slate-200 dark:border-zinc-700'" @click="go(n)">{{ n }}</button>
      </template>
      <button class="btn btn-ghost !px-3 !py-1.5" :disabled="page >= pages" aria-label="Berikutnya" @click="go(page + 1)">›</button>
    </div>
  </div>
</template>
