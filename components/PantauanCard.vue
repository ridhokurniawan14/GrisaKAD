<script setup lang="ts">
const { can } = usePermissions()
const auth = useAuth()
const mon = useLoad(async () => (can('journals.view') ? (await auth.api<{ data: { total: number; filled: number } }>('id', '/api/v1/me/journal/monitor')).data : null))
const d = computed(() => mon.data.value)
const pct = computed(() => (d.value && d.value.total ? Math.round((d.value.filled / d.value.total) * 100) : 100))
</script>

<template>
  <NuxtLink v-if="d && can('journals.view')" to="/pantauan" class="card flex items-center gap-3 px-4 py-3">
    <Icon name="clock" class="shrink-0" />
    <div class="min-w-0 flex-1">
      <div class="text-sm font-bold">Pantauan jurnal guru</div>
      <p class="text-sm">7 hari terakhir: <b :class="pct < 80 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'">{{ pct }}%</b> terisi ({{ d.filled }} dari {{ d.total }} pertemuan)</p>
    </div>
    <span class="text-xs muted">›</span>
  </NuxtLink>
</template>
