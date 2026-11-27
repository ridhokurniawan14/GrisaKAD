<script setup lang="ts">
defineProps<{ loading: boolean; updatedAt: Date | null }>()
defineEmits<{ refresh: [] }>()
</script>

<template>
  <div class="mb-3 flex items-center justify-between text-xs muted">
    <span>{{ updatedAt ? 'Diperbarui ' + updatedAt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : 'Memuat…' }}</span>
    <button class="inline-flex items-center gap-1 rounded-lg px-2 py-1 hover:bg-slate-100 dark:hover:bg-zinc-800" :disabled="loading" @click="$emit('refresh')">
      <Icon name="refresh" :class="{ 'animate-spin': loading }" /> Muat ulang
    </button>
  </div>
</template>
