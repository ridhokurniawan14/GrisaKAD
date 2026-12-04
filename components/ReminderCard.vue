<script setup lang="ts">
interface Rem { kind: 'student' | 'teacher'; key: string; title: string; message: string; remaining?: number; unpaid?: number; classes?: { name: string; unpaid: number }[] }

const auth = useAuth()
const rem = useLoad(async () => (await auth.api<{ data: Rem | null }>('pay', '/api/v1/me/reminder')).data)
const r = computed(() => rem.data.value)
const link = computed(() => (r.value?.kind === 'teacher' ? '/tagihan-kelas' : '/tagihan'))
</script>

<template>
  <NuxtLink v-if="r" :to="link" class="card flex items-start gap-3 border-2 !border-amber-400 px-4 py-3">
    <Icon name="clock" class="mt-0.5 shrink-0 text-amber-600" />
    <div class="min-w-0 flex-1">
      <div class="text-sm font-bold">{{ r.title }}</div>
      <p class="text-sm">{{ r.message }}</p>
      <p v-if="r.classes?.length" class="mt-0.5 text-xs muted">{{ r.classes.map((c) => `${c.name}: ${c.unpaid}`).join(' · ') }}</p>
    </div>
  </NuxtLink>
</template>
