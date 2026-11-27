<script setup lang="ts">
const { isDark, toggle } = useTheme()
</script>

<template>
  <button class="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-zinc-800" :aria-label="isDark ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'" @click="toggle()">
    <Icon :name="isDark ? 'sun' : 'moon'" />
  </button>
</template>
