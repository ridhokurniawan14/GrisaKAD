<script setup lang="ts">
import type { JurnalData } from '~/types/jurnal'

const auth = useAuth()
const jr = useLoad(async () => (await auth.api<{ data: JurnalData }>('id', '/api/v1/me/journal')).data)
const d = computed(() => jr.data.value)
const total = computed(() => d.value?.blocks.length ?? 0)
const done = computed(() => d.value?.blocks.filter((b) => b.journal).length ?? 0)
</script>

<template>
  <NuxtLink v-if="d && !d.holiday && total" to="/jurnal" class="card flex items-center gap-3 px-4 py-3" :class="done < total ? 'border-2 !border-sky-400' : ''">
    <Icon name="clock" class="shrink-0" />
    <div class="min-w-0 flex-1">
      <div class="text-sm font-bold">Jurnal mengajar hari ini</div>
      <p class="text-sm">{{ done }} dari {{ total }} pertemuan sudah diisi<span v-if="done < total"> — ketuk untuk mengisi</span>.</p>
    </div>
    <span class="text-xs muted">›</span>
  </NuxtLink>
</template>
