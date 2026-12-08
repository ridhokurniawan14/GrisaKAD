<script setup lang="ts">
import type { PoinList, PoinMine } from '~/types/poin'

const auth = useAuth()
const perms = usePermissions()
const student = computed(() => auth.me.value?.type === 'student')
const handler = computed(() => perms.can('discipline.manage') || perms.can('discipline.view'))

const mine = useLoad(async () => (student.value ? (await auth.api<{ data: PoinMine }>('id', '/api/v1/me/discipline/mine')).data : null))
const ov = useLoad(async () => (handler.value ? await auth.api<PoinList>('id', '/api/v1/me/discipline/overview?per_page=1') : null))
</script>

<template>
  <!-- Siswa: muncul bila punya poin. BK: muncul bila ada siswa yang perlu surat. -->
  <AlertStrip v-if="student && mine.data.value && mine.data.value.total > 0" to="/poin" emoji="⚖️" tone="amber" :title="`Poin pelanggaran: ${mine.data.value.total}`" :text="mine.data.value.level ? `Tingkat ${mine.data.value.level}` : 'Ketuk untuk melihat riwayat'" />
  <AlertStrip v-else-if="handler && ov.data.value && ov.data.value.suggest_count > 0" to="/poin" emoji="⚖️" tone="rose" title="Siswa perlu surat SP/DO" :text="`${ov.data.value.suggest_count} siswa sudah mencapai batas poin`" />
</template>
