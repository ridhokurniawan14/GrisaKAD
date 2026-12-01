<script setup lang="ts">
const notif = useNotifications()
const tone = (t: string) => t === 'ok' ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-500/40 dark:bg-emerald-500/10' : t === 'bad' ? 'border-rose-300 bg-rose-50 dark:border-rose-500/40 dark:bg-rose-500/10' : 'border-amber-300 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/10'
</script>

<template>
  <section v-if="notif.notices.value.length" class="mb-4 space-y-2" aria-live="polite">
    <div v-for="n in notif.notices.value" :key="n.key" class="flex items-start gap-3 rounded-2xl border p-3.5 text-sm" :class="tone(n.tone)">
      <Icon name="bell" class="mt-0.5" />
      <div class="min-w-0 flex-1">
        <div class="font-bold">{{ n.title }}</div>
        <div class="text-xs">{{ n.body }}</div>
      </div>
    </div>
    <div class="flex items-center justify-end gap-3 text-xs font-semibold">
      <NuxtLink to="/tagihan#riwayat" class="text-amber-700 dark:text-amber-300">Lihat riwayat</NuxtLink>
      <button class="muted" @click="notif.markAllRead()">Tutup</button>
    </div>
  </section>
</template>
