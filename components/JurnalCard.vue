<script setup lang="ts">
import type { JurnalData } from '~/types/jurnal'

const auth = useAuth()
const jr = useLoad(async () => (await auth.api<{ data: JurnalData }>('id', '/api/v1/me/journal')).data)
const d = computed(() => jr.data.value)
const total = computed(() => d.value?.blocks.length ?? 0)
const done = computed(() => d.value?.blocks.filter((b) => b.journal).length ?? 0)
</script>

<template>
  <!-- Hanya muncul bila masih ada jurnal yang belum diisi. -->
  <AlertStrip v-if="d && !d.holiday && total && done < total" to="/jurnal" icon="clock" tone="sky" title="Jurnal mengajar hari ini" :text="`${done} dari ${total} pertemuan terisi · ketuk untuk mengisi`" />
</template>