<script setup lang="ts">
const { mode, set } = useTheme()
const options = [
  { key: 'system', label: 'Otomatis' },
  { key: 'light', label: 'Terang' },
  { key: 'dark', label: 'Gelap' },
] as const
</script>

<template>
  <div class="inline-flex w-full rounded-xl bg-slate-100 p-1 dark:bg-zinc-800" role="radiogroup" aria-label="Tema tampilan">
    <button
      v-for="o in options" :key="o.key" role="radio" :aria-checked="mode === o.key"
      class="flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition"
      :class="mode === o.key ? 'bg-white text-slate-900 shadow-sm dark:bg-zinc-950 dark:text-zinc-100' : 'text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200'"
      @click="set(o.key)"
    >{{ o.label }}</button>
  </div>
</template>
