<script setup lang="ts">
useHead({ title: 'Poin · GrisaKAD' })

const auth = useAuth()
const perms = usePermissions()
const handler = computed(() => perms.can('discipline.manage') || perms.can('discipline.view'))
const isStudent = computed(() => auth.me.value?.type === 'student')
</script>

<template>
  <PoinKelola v-if="handler" />
  <PoinSaya v-else-if="isStudent" />
  <PoinWali v-else />
</template>
