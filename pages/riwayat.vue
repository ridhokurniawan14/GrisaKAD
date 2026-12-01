<script setup lang="ts">
// Riwayat sudah digabung ke halaman Tagihan; alamat lama tetap hidup agar tautan lama tidak patah.
await navigateTo({ path: '/tagihan', hash: '#riwayat' }, { replace: true })
</script>

<template><div /></template>