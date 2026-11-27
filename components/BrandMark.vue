<script setup lang="ts">
const props = withDefaults(defineProps<{ size?: 'sm' | 'lg'; stacked?: boolean }>(), { size: 'sm', stacked: false })
const { brand } = useBrand()
</script>

<template>
  <div class="flex items-center gap-2.5" :class="props.stacked ? 'flex-col text-center' : ''">
    <img v-if="brand.logo" :src="brand.logo" alt="" class="object-contain" :class="props.size === 'lg' ? 'h-16 w-16' : 'h-8 w-8'">
    <div class="font-extrabold tracking-tight" :class="props.size === 'lg' ? 'text-3xl' : 'text-lg'">Grisa<span class="text-amber-500">KAD</span></div>
  </div>
</template>
