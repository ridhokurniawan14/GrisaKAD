<script setup lang="ts">
import type { StudentBills } from '~/types'

useHead({ title: 'Tagihan siswa · GrisaKAD' })

const auth = useAuth()
const route = useRoute()
const { data, error, loading, updatedAt, load } = useLoad(async () =>
  (await auth.api<{ data: StudentBills }>('pay', `/api/v1/students/${encodeURIComponent(String(route.params.id))}/bills`)).data)
</script>

<template>
  <div>
    <NuxtLink to="/kelas" class="mb-3 inline-flex items-center gap-1 text-sm font-medium text-amber-700 dark:text-amber-300"><Icon name="back" /> Kembali ke kelas</NuxtLink>
    <LoadBar :loading="loading" :updated-at="updatedAt" @refresh="load()" />

    <Skeleton v-if="loading && !data" />
    <div v-else-if="error && !data" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ error }}</div>
    <template v-else-if="data">
      <BillSummary :data="data" />
      <h2 class="mb-2 mt-6 text-base font-bold">Riwayat pembayaran</h2>
      <PaymentHistory :path="`/api/v1/students/${encodeURIComponent(String(route.params.id))}/payments`" />
    </template>
  </div>
</template>
