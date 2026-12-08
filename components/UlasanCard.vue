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
  <!-- Siswa: hanya muncul saat ada guru yang belum dinilai. Guru: akses lewat Menu → Ulasan guru. -->
  <AlertStrip v-if="type === 'student' && stu.data.value?.open && left > 0" to="/ulasan" emoji="★" tone="amber" title="Nilai guru-gurumu" :text="`${left} guru belum dinilai · sampai ${tgl(stu.data.value.period!.closes_on)} · anonim`" />
</template>