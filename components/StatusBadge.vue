<script setup lang="ts">
const props = defineProps<{ status: string }>()

const cls: Record<string, string> = {
  lunas: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  sebagian: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  belum: 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300',
  tidak_ada_tagihan: 'bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400',
}
</script>

<template>
  <span class="inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold" :class="cls[props.status] ?? cls.tidak_ada_tagihan">
    {{ STATUS_LABEL[props.status] ?? props.status }}
  </span>
</template>
