<script setup lang="ts">
const props = withDefaults(defineProps<{ open: boolean; title: string; text?: string; confirmLabel?: string; busy?: boolean; danger?: boolean }>(), { text: '', confirmLabel: 'Ya, lanjutkan', busy: false, danger: false })
const emit = defineEmits<{ (e: 'confirm'): void; (e: 'cancel'): void }>()

watch(() => props.open, (o) => { if (import.meta.client) document.body.style.overflow = o ? 'hidden' : '' })
onBeforeUnmount(() => { if (import.meta.client) document.body.style.overflow = '' })
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-[80] flex items-end justify-center overflow-hidden bg-black/50 p-4 sm:items-center" role="dialog" aria-modal="true" @click.self="emit('cancel')" @keydown.esc="emit('cancel')">
      <div class="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl dark:bg-zinc-900">
        <h3 class="text-base font-bold">{{ title }}</h3>
        <p v-if="text" class="mt-1.5 text-sm muted">{{ text }}</p>
        <div class="mt-5 grid grid-cols-2 gap-2">
          <button class="btn btn-ghost" :disabled="busy" @click="emit('cancel')">Batal</button>
          <button class="btn" :class="danger ? 'bg-rose-500 text-white hover:bg-rose-400' : 'btn-primary'" :disabled="busy" @click="emit('confirm')">{{ busy ? 'Memproses…' : confirmLabel }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
