<script setup lang="ts">
import type { StudentBills } from '~/types'

useHead({ title: 'Tagihan siswa · GrisaKAD' })

const auth = useAuth()
const route = useRoute()
const wa = useWhatsApp()
onMounted(() => wa.load())
const { data, error, loading, updatedAt, load } = useLoad(async () =>
  (await auth.api<{ data: StudentBills }>('pay', `/api/v1/students/${encodeURIComponent(String(route.params.id))}/bills`)).data)
</script>

<template>
  <div>
    <NuxtLink to="/tagihan-kelas" class="mb-3 inline-flex items-center gap-1 text-sm font-medium text-amber-700 dark:text-amber-300"><Icon name="back" /> Kembali</NuxtLink>
    <LoadBar :loading="loading" :updated-at="updatedAt" @refresh="load()" />

    <Skeleton v-if="loading && !data" />
    <div v-else-if="error && !data" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ error }}</div>
    <template v-else-if="data">
      <BillSummary :data="data" />
      <div v-if="data.total.remaining > 0" class="mt-3">
        <a v-if="wa.link(wa.find(data.student.id, data.student.nisn), data.student, data.total.remaining, data.categories.filter((k) => k.remaining > 0))" :href="wa.link(wa.find(data.student.id, data.student.nisn), data.student, data.total.remaining, data.categories.filter((k) => k.remaining > 0))!" target="_blank" rel="noopener" class="btn btn-primary w-full">
          Kirim WhatsApp ({{ wa.label(wa.find(data.student.id, data.student.nisn)).replace('WA ', '') }})
        </a>
        <p v-else class="text-center text-xs muted">Belum ada nomor orang tua/siswa yang bisa dihubungi.</p>
      </div>
      <h2 class="mb-2 mt-6 text-base font-bold">Riwayat pembayaran</h2>
      <PaymentHistory :path="`/api/v1/students/${encodeURIComponent(String(route.params.id))}/payments`" />
    </template>
  </div>
</template>
