<script setup lang="ts">
const props = withDefaults(defineProps<{ modelValue?: number; readonly?: boolean; size?: number }>(), { modelValue: 0, readonly: false, size: 28 })
const emit = defineEmits<{ 'update:modelValue': [v: number] }>()
const labels = ['', 'Sangat kurang', 'Kurang', 'Cukup', 'Baik', 'Sangat baik']
const pct = computed(() => Math.max(0, Math.min(100, (props.modelValue / 5) * 100)))
</script>

<template>
  <!-- Tampilan saja (boleh pecahan, mis. 4,3) -->
  <span v-if="readonly" class="relative inline-block whitespace-nowrap leading-none" :style="{ fontSize: size + 'px' }" role="img" :aria-label="`${modelValue} dari 5 bintang`">
    <span class="text-slate-300 dark:text-zinc-700">★★★★★</span>
    <span class="absolute left-0 top-0 overflow-hidden text-amber-400" :style="{ width: pct + '%' }">★★★★★</span>
  </span>

  <!-- Isian: ketuk bintang -->
  <span v-else class="inline-flex flex-col">
    <span class="inline-flex gap-1" role="radiogroup">
      <button v-for="n in 5" :key="n" type="button" class="leading-none transition active:scale-90" :style="{ fontSize: size + 'px' }"
        :class="n <= modelValue ? 'text-amber-400' : 'text-slate-300 hover:text-amber-300 dark:text-zinc-700'"
        :aria-label="`${n} bintang`" :aria-checked="n === modelValue" role="radio" @click="emit('update:modelValue', n)">★</button>
    </span>
    <span class="mt-0.5 h-4 text-xs muted">{{ labels[modelValue] ?? '' }}</span>
  </span>
</template>
