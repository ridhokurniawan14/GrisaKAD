<script setup lang="ts">
const notif = useNotifications()
const route = useRoute()
const open = ref(false)
const root = ref<HTMLElement | null>(null)

const dot = (t: string) => t === 'ok' ? 'bg-emerald-500' : t === 'bad' ? 'bg-rose-500' : 'bg-amber-500'
const when = (at: number) => new Date(at).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

function toggle() {
  open.value = !open.value
  if (open.value) notif.check().then(() => { /* data terbaru */ })
}

// Dibaca saat panel dibuka; item tetap tampil, hanya penanda baru yang hilang.
watch(open, (v) => { if (v) setTimeout(() => notif.markAllRead(), 600) })

const outside = (e: MouseEvent) => { if (open.value && root.value && !root.value.contains(e.target as Node)) open.value = false }
const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') open.value = false }
onMounted(() => { document.addEventListener('click', outside); document.addEventListener('keydown', esc) })
onBeforeUnmount(() => { document.removeEventListener('click', outside); document.removeEventListener('keydown', esc) })
watch(() => route.fullPath, () => { open.value = false })
</script>

<template>
  <div ref="root">
    <button class="relative rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-zinc-800" aria-label="Notifikasi" :aria-expanded="open" @click="toggle">
      <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke-width="1.7" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" /></svg>
      <span v-if="notif.unread.value" class="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{{ notif.unread.value }}</span>
    </button>

    <div v-if="open" class="fixed inset-x-3 top-[calc(3.5rem+env(safe-area-inset-top)+0.25rem)] z-40 max-h-[70vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-zinc-700 dark:bg-zinc-900" role="dialog" aria-label="Notifikasi">
      <div class="border-b border-slate-100 px-4 py-3 text-sm font-bold dark:border-zinc-800">Notifikasi</div>
      <p v-if="!notif.items.value.length" class="px-4 py-8 text-center text-sm muted">Belum ada notifikasi.</p>
      <ul v-else class="divide-y divide-slate-100 dark:divide-zinc-800">
        <li v-for="n in notif.items.value" :key="n.key" class="flex gap-3 px-4 py-3">
          <span class="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" :class="dot(n.tone)" />
          <div class="min-w-0 flex-1">
            <div class="text-sm font-semibold">{{ n.title }}</div>
            <div class="text-xs">{{ n.body }}</div>
            <div class="mt-0.5 text-[11px] muted">{{ when(n.at) }}</div>
          </div>
        </li>
      </ul>
      <NuxtLink to="/tagihan#riwayat" class="block border-t border-slate-100 px-4 py-3 text-center text-xs font-semibold text-amber-700 dark:border-zinc-800 dark:text-amber-300">Lihat riwayat pembayaran</NuxtLink>
    </div>
  </div>
</template>
