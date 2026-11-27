<script setup lang="ts">
useHead({ title: 'Riwayat pembayaran · GrisaKAD' })
</script>

<template>
  <div>
    <h1 class="mb-1 text-xl font-bold">Riwayat pembayaran</h1>
    <PaymentHistory path="/api/v1/me/payments" />
    <p class="mt-4 text-xs muted">Ketuk satu pembayaran untuk melihat rinciannya. Pembayaran transfer berstatus “Menunggu verifikasi” sampai dicek bendahara.</p>
  </div>
</template>
