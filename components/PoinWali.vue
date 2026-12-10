<script setup lang="ts">
import type { PoinWaliRow } from '~/types/poin'

const auth = useAuth()
const inactive = ref(false)
const { data, error, loading, load } = useLoad(async () => (await auth.api<{ data: PoinWaliRow[] }>('id', `/api/v1/me/discipline/homeroom?include_inactive=${inactive.value ? 1 : 0}`)).data)
watch(inactive, () => load(true))
const open = ref<string | null>(null)
const bln = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const fmt = (ymd: string) => { const [, m, d] = ymd.slice(0, 10).split('-').map(Number); return `${d} ${bln[m - 1]}` }
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-xl font-bold">Poin siswa kelas saya</h1>
    <p class="text-sm muted">Siswa di kelas yang Anda walikan yang memiliki poin pelanggaran. Pencatatan dilakukan Guru BK.</p>
    <label class="flex items-center gap-2 text-sm"><input v-model="inactive" type="checkbox"> Termasuk siswa nonaktif (keluar/DO)</label>
    <Skeleton v-if="loading && !data" />
    <div v-else-if="error && !data" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ error }}</div>
    <p v-else-if="!data?.length" class="card p-5 text-sm muted">Tidak ada siswa berpoin di kelas Anda. 👍</p>
    <div v-else class="space-y-2">
      <div v-for="s in data" :key="s.uuid" class="card text-sm">
        <button class="flex w-full items-center justify-between gap-3 p-4 text-left" @click="open = open === s.uuid ? null : s.uuid">
          <div class="min-w-0"><div class="truncate font-semibold">{{ s.name }} <span v-if="s.inactive" class="ml-1 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-zinc-700 dark:text-zinc-200">{{ s.status_label ?? 'Nonaktif' }}</span></div><div class="text-xs muted">{{ s.class }}<template v-if="s.level"> · {{ s.level }}</template></div></div>
          <div class="text-2xl font-extrabold text-rose-600 dark:text-rose-400">{{ s.total }}</div>
        </button>
        <ul v-if="open === s.uuid" class="space-y-1 border-t border-slate-100 px-4 py-3 dark:border-zinc-800">
          <li v-for="(r, i) in s.records" :key="i" class="flex justify-between gap-2 text-xs"><span class="truncate">{{ fmt(r.occurred_on) }} · {{ r.type_name }}</span><b :class="r.kind === 'prestasi' ? 'text-emerald-600' : 'text-rose-600'">{{ r.kind === 'prestasi' ? '−' : '+' }}{{ r.points }}</b></li>
        </ul>
      </div>
    </div>
  </div>
</template>