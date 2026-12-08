<script setup lang="ts">
const auth = useAuth()
const duty = computed(() => (auth.me.value as any)?.gate_duty as { until: string; note: string | null } | null)
const bln = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const tgl = (ymd: string) => { const [, m, d] = ymd.split('-').map(Number); return `${d} ${bln[m - 1]}` }
</script>

<template>
  <AlertStrip v-if="duty" to="/pemindai" icon="scan" tone="emerald" title="Anda piket gerbang hari ini" :text="`Buka pemindai · sampai ${tgl(duty.until)}${duty.note ? ' · ' + duty.note : ''}`" />
</template>