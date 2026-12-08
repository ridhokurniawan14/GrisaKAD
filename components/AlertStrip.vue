<script setup lang="ts">
withDefaults(defineProps<{ to: string; icon?: string; emoji?: string; tone?: 'amber' | 'emerald' | 'sky' | 'rose' | 'plain'; title: string; text?: string }>(), { icon: 'clock', tone: 'plain', text: '' })
const ring: Record<string, string> = { amber: 'border-amber-400/70 bg-amber-50 dark:bg-amber-500/10', emerald: 'border-emerald-400/70 bg-emerald-50 dark:bg-emerald-500/10', sky: 'border-sky-400/70 bg-sky-50 dark:bg-sky-500/10', rose: 'border-rose-400/70 bg-rose-50 dark:bg-rose-500/10', plain: 'border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900' }
</script>

<template>
  <NuxtLink :to="to" class="flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 transition active:scale-[.99]" :class="ring[tone]">
    <span v-if="emoji" class="text-lg leading-none">{{ emoji }}</span>
    <Icon v-else :name="icon" class="shrink-0" />
    <div class="min-w-0 flex-1 leading-tight">
      <div class="truncate text-sm font-bold">{{ title }}</div>
      <div v-if="text" class="truncate text-xs muted">{{ text }}</div>
    </div>
    <Icon name="chevron" class="!h-4 !w-4 muted" />
  </NuxtLink>
</template>
