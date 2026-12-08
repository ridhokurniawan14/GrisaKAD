<script setup lang="ts">
const auth = useAuth()
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const now = new Date()
const from = ref(ymd(new Date(now.getFullYear(), now.getMonth(), 1)))
const to = ref(ymd(now))
const busy = ref(false)
const err = ref('')
const url = ref<string | null>(null)

const preset = (k: 'bulan' | 'lalu' | 'minggu') => {
  const n = new Date()
  if (k === 'bulan') { from.value = ymd(new Date(n.getFullYear(), n.getMonth(), 1)); to.value = ymd(n) }
  if (k === 'lalu') { from.value = ymd(new Date(n.getFullYear(), n.getMonth() - 1, 1)); to.value = ymd(new Date(n.getFullYear(), n.getMonth(), 0)) }
  if (k === 'minggu') { const s = new Date(); s.setDate(n.getDate() - 6); from.value = ymd(s); to.value = ymd(n) }
}

async function make() {
  err.value = ''
  if (!from.value || !to.value || from.value > to.value) { err.value = 'Rentang tanggal tidak valid.'; return }
  busy.value = true
  try {
    const blob = await auth.api<Blob>('id', `/api/v1/me/journal/pdf?from=${from.value}&to=${to.value}`, { responseType: 'blob' })
    if (url.value) URL.revokeObjectURL(url.value)
    url.value = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }))
    window.open(url.value, '_blank')
  } catch (e) {
    err.value = 'Belum ada jurnal pada rentang tanggal tersebut atau rentang terlalu panjang (maks. 3 bulan).'
    try { const t = await (e as any)?.response?.text?.(); if (t) { const j = JSON.parse(t); if (j?.message) err.value = j.message } } catch { /* abaikan */ }
  } finally { busy.value = false }
}
</script>

<template>
  <section class="card space-y-4 p-5">
    <div>
      <h2 class="text-base font-bold">Cetak jurnal mengajar (PDF)</h2>
      <p class="text-sm muted">Berkop sekolah, lengkap dengan tanda tangan guru dan kepala sekolah. Maksimal 3 bulan sekali cetak.</p>
    </div>
    <div class="flex flex-wrap gap-2">
      <button class="btn btn-ghost !px-3 !py-1.5 text-xs" @click="preset('minggu')">7 hari terakhir</button>
      <button class="btn btn-ghost !px-3 !py-1.5 text-xs" @click="preset('bulan')">Bulan ini</button>
      <button class="btn btn-ghost !px-3 !py-1.5 text-xs" @click="preset('lalu')">Bulan lalu</button>
    </div>
    <div class="grid gap-3 sm:grid-cols-2">
      <label class="block text-sm font-medium">Dari tanggal
        <input v-model="from" type="date" class="mt-1 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2.5 dark:border-zinc-700">
      </label>
      <label class="block text-sm font-medium">Sampai tanggal
        <input v-model="to" type="date" class="mt-1 w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2.5 dark:border-zinc-700">
      </label>
    </div>
    <p v-if="err" class="text-sm text-rose-600 dark:text-rose-400">{{ err }}</p>
    <button class="btn btn-primary w-full" :disabled="busy" @click="make">{{ busy ? 'Menyiapkan PDF…' : 'Buat & buka PDF' }}</button>
    <p v-if="url" class="text-center text-xs muted">Jika tab baru tidak terbuka, <a :href="url" target="_blank" class="font-semibold text-amber-700 dark:text-amber-300">ketuk di sini</a>.</p>
  </section>
</template>
