<script setup lang="ts">
const { roles } = usePermissions()
const label: Record<string, string> = {
  superadmin: 'Super Admin', kepala_sekolah: 'Kepala Sekolah', waka_kurikulum: 'Waka Kurikulum', waka_kesiswaan: 'Waka Kesiswaan',
  waka_humas: 'Waka Humas', waka_sarpras: 'Waka Sarpras', guru_bk: 'Guru BK', tu: 'Tata Usaha', guru: 'Guru',
}
</script>

<template>
  <div v-if="roles.length" class="mt-2 flex flex-wrap gap-1.5">
    <span v-for="r in roles" :key="r" class="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">{{ label[r] ?? r }}</span>
  </div>
</template>
