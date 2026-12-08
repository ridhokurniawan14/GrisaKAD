<script setup lang="ts">
const anns = useAnnouncements()
const list = ref<any[]>([])
onMounted(async () => { try { list.value = (await anns.fetchAll()).slice(0, 5) } catch { /* disembunyikan */ } })
const unread = computed(() => list.value.filter(anns.isUnread).length)
const top = computed(() => list.value.find(anns.isUnread) ?? list.value[0] ?? null)
</script>

<template>
  <NuxtLink v-if="top" to="/pengumuman" class="flex items-center gap-3 rounded-2xl border px-3.5 py-2.5" :class="unread ? 'border-amber-400/70 bg-amber-50 dark:bg-amber-500/10' : 'border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900'">
    <Icon name="megaphone" class="shrink-0" />
    <div class="min-w-0 flex-1 leading-tight">
      <div class="truncate text-sm font-bold">{{ top.title }}</div>
      <div class="truncate text-xs muted">{{ top.body }}</div>
    </div>
    <span v-if="unread" class="shrink-0 rounded-full bg-emerald-500 px-2 py-0.5 text-[11px] font-bold text-white">{{ unread }} baru</span>
    <span v-else class="shrink-0 text-xs font-semibold text-amber-700 dark:text-amber-300">Semua ›</span>
  </NuxtLink>
</template>
