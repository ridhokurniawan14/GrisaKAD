<script setup lang="ts">
import type { StudentBills } from '~/types'

useHead({ title: 'Tagihan · GrisaKAD' })

const auth = useAuth()
const { data, error, loading, updatedAt, load } = useLoad(async () => (await auth.api<{ data: StudentBills }>('pay', '/api/v1/me/bills')).data)
</script>

<template>
  <div>
    <h1 class="mb-1 text-xl font-bold">Tagihan saya</h1>
    <LoadBar :loading="loading" :updated-at="updatedAt" @refresh="load()" />

    <Skeleton v-if="loading && !data" />
    <div v-else-if="error && !data" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ error }}</div>
    <template v-else-if="data">
      <p v-if="error" class="mb-3 text-xs text-rose-600 dark:text-rose-400">{{ error }}</p>
      <BillSummary :data="data" />
      <p class="mt-4 text-xs muted">
        Pembayaran dilakukan di kasir sekolah. Data di sini dibaca langsung dari GrisaPay dan hanya bisa dilihat.
      </p>
    </template>
  </div>
</template>
