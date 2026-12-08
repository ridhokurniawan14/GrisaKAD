<script setup lang="ts">
const { can } = usePermissions()
const auth = useAuth()
const mon = useLoad(async () => (can('journals.view') ? (await auth.api<{ data: { total: number; filled: number } }>('id', '/api/v1/me/journal/monitor')).data : null))
const d = computed(() => mon.data.value)
const pct = computed(() => (d.value && d.value.total ? Math.round((d.value.filled / d.value.total) * 100) : 100))
</script>

<template>
  <AlertStrip v-if="d && can('journals.view')" to="/pantauan" icon="clock" :tone="pct < 80 ? 'rose' : 'plain'" title="Pantauan jurnal guru" :text="`7 hari terakhir ${pct}% terisi (${d.filled}/${d.total})`" />
</template>