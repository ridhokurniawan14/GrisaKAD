<script setup lang="ts">
interface Rem { kind: 'student' | 'teacher'; key: string; title: string; message: string; remaining?: number; unpaid?: number; classes?: { name: string; unpaid: number }[] }

const auth = useAuth()
const rem = useLoad(async () => (await auth.api<{ data: Rem | null }>('pay', '/api/v1/me/reminder')).data)
const r = computed(() => rem.data.value)
const link = computed(() => (r.value?.kind === 'teacher' ? '/tagihan-kelas' : '/tagihan'))
</script>

<template>
  <AlertStrip v-if="r" :to="link" icon="clock" tone="amber" :title="r.title" :text="r.message" />
</template>