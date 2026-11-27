<script setup lang="ts">
const props = withDefaults(defineProps<{ name?: string | null; size?: 'sm' | 'md' | 'lg' }>(), { name: '', size: 'md' })

const photo = usePhoto()
onMounted(() => { photo.load() })

const initials = computed(() => (props.name ?? '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase())
const dim = computed(() => ({ sm: 'h-10 w-10 text-sm', md: 'h-16 w-16 text-xl', lg: 'h-24 w-24 text-3xl' })[props.size])
</script>

<template>
  <div class="relative shrink-0 overflow-hidden rounded-full bg-amber-500/15 font-extrabold text-amber-700 dark:text-amber-300" :class="dim" aria-hidden="true">
    <img v-if="photo.approvedUrl.value" :src="photo.approvedUrl.value" alt="" class="h-full w-full object-cover" style="object-position: center 25%">
    <div v-else class="flex h-full w-full items-center justify-center">{{ initials }}</div>
  </div>
</template>
