<script setup lang="ts">
import type { UlasanForm, UlasanPeriod } from '~/types/ulasan'

const auth = useAuth()
const type = computed(() => auth.me.value?.type)

const stu = useLoad(async () => (type.value === 'student' ? (await auth.api<{ data: UlasanForm }>('id', '/api/v1/me/reviews')).data : null))
const tch = useLoad(async () => (type.value === 'teacher' ? (await auth.api<{ data: { periods: UlasanPeriod[]; locked?: boolean } }>('id', '/api/v1/me/reviews/mine')).data : null))

const left = computed(() => (stu.data.value?.teachers ?? []).filter((t) => !t.done).length)
const bln = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const tgl = (ymd: string) => { const [, m, d] = ymd.split('-').map(Number); return `${d} ${bln[m - 1]}` }
</script>

<template>
  <NuxtLink v-if="type === 'student' && stu.data.value?.open && left > 0" to="/ulasan" class="card flex items-center gap-3 border-2 !border-amber-400 px-4 py-3">
    <span class="text-2xl text-amber-400">★</span>
    <div class="min-w-0 flex-1">
      <div class="text-sm font-bold">Nilai guru-gurumu</div>
      <p class="text-sm">{{ left }} guru belum dinilai · sampai {{ tgl(stu.data.value.period!.closes_on) }} · anonim</p>
    </div>
    <span class="text-xs muted">›</span>
  </NuxtLink>

  <NuxtLink v-else-if="type === 'teacher' && tch.data.value?.periods?.length" to="/ulasan-hasil" class="card flex items-center gap-3 px-4 py-3">
    <span class="text-2xl text-amber-400">★</span>
    <div class="min-w-0 flex-1">
      <div class="text-sm font-bold">Ulasan guru</div>
      <p class="text-sm">{{ tch.data.value.locked ? 'Pengisian siswa sedang berjalan' : 'Lihat hasil ulasan dari siswa' }}</p>
    </div>
    <span class="text-xs muted">›</span>
  </NuxtLink>
</template>
