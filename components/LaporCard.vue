<script setup lang="ts">
import type { LpInbox } from '~/types/laporan'

const auth = useAuth()
const perms = usePermissions()
const handler = computed(() => perms.can('reports.handle') || perms.can('reports.view'))
const inbox = useLoad(async () => (handler.value ? await auth.api<LpInbox>('id', '/api/v1/me/reports/inbox?per_page=1') : null))
const baru = computed(() => inbox.data.value?.counts?.baru ?? 0)
</script>

<template>
  <!-- Hanya muncul untuk BK/Waka bila ada laporan baru. Pelapor memakai tab/menu "Lapor". -->
  <AlertStrip v-if="handler && baru > 0" to="/bk" emoji="🛡️" tone="rose" title="Laporan BK baru" :text="`${baru} laporan menunggu diproses`" />
</template>