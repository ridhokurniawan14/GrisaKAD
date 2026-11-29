<script setup lang="ts">
useHead({ title: 'Pengumuman · GrisaKAD' })

const ann = useAnnouncements()
const { data, error, loading, updatedAt, load } = useLoad(() => ann.fetchAll())
const unreadAtOpen = ref<Set<number>>(new Set())
const failed = ref('')

watch(data, (list) => {
  if (!list) return
  if (!unreadAtOpen.value.size) unreadAtOpen.value = new Set(list.filter(ann.isUnread).map((a) => a.id))
  ann.markRead(list)
}, { immediate: true })

async function openAttachment(a: any) {
  failed.value = ''
  try { await ann.open(a) } catch { failed.value = 'Lampiran tidak dapat dibuka. Coba lagi.' }
}
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-xl font-bold">Pengumuman</h1>
    <LoadBar :loading="loading" :updated-at="updatedAt" @refresh="load()" />
    <Skeleton v-if="loading && !data" />
    <div v-else-if="error && !data" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ error }}</div>
    <div v-else-if="data && !data.length" class="card p-5 text-sm muted">Belum ada pengumuman.</div>

    <article v-for="a in data ?? []" :key="a.id" class="card space-y-2 p-5">
      <div class="flex flex-wrap items-center gap-2 text-xs">
        <span v-if="a.pinned" class="rounded-full bg-amber-500/15 px-2.5 py-0.5 font-semibold text-amber-700 dark:text-amber-300">Disematkan</span>
        <span v-if="unreadAtOpen.has(a.id)" class="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300">Baru</span>
        <span class="muted">{{ tanggal(a.published_at) }}</span>
      </div>
      <h2 class="text-base font-bold">{{ a.title }}</h2>
      <p class="whitespace-pre-line break-words text-sm">{{ a.body }}</p>
      <button v-if="a.attachment" class="btn btn-ghost inline-flex items-center gap-2" @click="openAttachment(a)"><Icon name="download" /> {{ a.attachment.name }}</button>
    </article>
    <p v-if="failed" class="text-sm text-rose-600 dark:text-rose-400">{{ failed }}</p>
  </div>
</template>
