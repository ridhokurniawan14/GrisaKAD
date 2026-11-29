<script setup lang="ts">
import type { Profile } from '~/types'

useHead({ title: 'Biodata · GrisaKAD' })

const auth = useAuth()
const { data, error, loading, updatedAt, load } = useLoad(async () => (await auth.api<{ data: Profile }>('id', '/api/v1/me/profile')).data)

const RELATION: Record<string, string> = { ayah: 'Ayah', ibu: 'Ibu', wali: 'Wali' }
const STATUS: Record<string, string> = { aktif: 'Aktif', active: 'Aktif', lulus: 'Lulus', mutasi: 'Pindah', do: 'Keluar' }

const rows = computed(() => {
  const d = data.value
  if (!d) return []
  return [
    ['NISN', d.nisn],
    ['NIS', d.nis],
    ['Jenis kelamin', d.gender === 'L' ? 'Laki-laki' : d.gender === 'P' ? 'Perempuan' : d.gender],
    ['Tempat lahir', d.birth_place],
    ['Tanggal lahir', d.birth_date ? tanggalLahir(d.birth_date) : null],
    ['Kelas', d.class],
    ['Jurusan', d.major],
    ['Angkatan', d.entry_year ? String(d.entry_year) : null],
    ['Status', d.status ? (STATUS[d.status.toLowerCase()] ?? d.status) : null],
    ['No. HP', d.phone],
    ['Alamat', d.address],
  ] as [string, string | null][]
})
</script>

<template>
  <div>
    <h1 class="mb-1 text-xl font-bold">Biodata</h1>
    <LoadBar :loading="loading" :updated-at="updatedAt" @refresh="load()" />

    <Skeleton v-if="loading && !data" />
    <div v-else-if="error && !data" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ error }}</div>

    <div v-else-if="data" class="space-y-4">
      <section class="card flex items-center gap-4 p-5">
        <Avatar :name="data.full_name" size="lg" />
        <div class="min-w-0">
          <h2 class="truncate text-lg font-bold">{{ data.full_name }}</h2>
          <p class="text-sm muted">{{ data.class ?? 'Belum ada kelas' }}<template v-if="data.entry_year"> · Angkatan {{ data.entry_year }}</template></p>
          <p v-if="data.nisn" class="text-sm muted">NISN {{ data.nisn }}</p>
          <NuxtLink to="/foto" class="mt-1 inline-block text-sm font-semibold text-amber-700 dark:text-amber-300">Ubah foto profil</NuxtLink>
        </div>
      </section>

      <section class="rounded-2xl border border-amber-300/60 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
        <div class="font-semibold">Periksa data kamu</div>
        <p class="mt-1">Data ini hanya bisa dilihat dan tidak bisa diubah sendiri. Kalau ada yang tidak sesuai, ajukan perbaikan dengan melampirkan <strong>Kartu Keluarga (KK)</strong>; operator akan memeriksanya.</p>
        <NuxtLink to="/perbaikan" class="mt-2 inline-block font-semibold underline">Ajukan perbaikan data</NuxtLink>
      </section>

      <section class="card">
        <h3 class="border-b border-slate-100 px-4 py-3 text-sm font-bold dark:border-zinc-800">Data diri</h3>
        <dl class="divide-y divide-slate-100 dark:divide-zinc-800">
          <div v-for="[k, v] in rows" :key="k" class="flex items-start justify-between gap-4 px-4 py-3 text-sm">
            <dt class="shrink-0 muted">{{ k }}</dt>
            <dd class="min-w-0 break-words text-right font-medium" :class="{ 'muted !font-normal': !v }">{{ v || '—' }}</dd>
          </div>
        </dl>
      </section>

      <section v-for="g in data.guardians" :key="g.relation" class="card">
        <h3 class="border-b border-slate-100 px-4 py-3 text-sm font-bold dark:border-zinc-800">{{ RELATION[g.relation] ?? g.relation }}</h3>
        <dl class="divide-y divide-slate-100 dark:divide-zinc-800">
          <div class="flex justify-between gap-4 px-4 py-3 text-sm"><dt class="muted">Nama</dt><dd class="text-right font-medium" :class="{ 'muted !font-normal': !g.name }">{{ g.name || '—' }}</dd></div>
          <div class="flex justify-between gap-4 px-4 py-3 text-sm"><dt class="muted">Pekerjaan</dt><dd class="text-right font-medium" :class="{ 'muted !font-normal': !g.occupation }">{{ g.occupation || '—' }}</dd></div>
          <div class="flex justify-between gap-4 px-4 py-3 text-sm"><dt class="muted">No. HP / WhatsApp</dt><dd class="text-right font-medium" :class="{ 'muted !font-normal': !g.whatsapp }">{{ g.whatsapp || '—' }}</dd></div>
        </dl>
      </section>
      <p v-if="!data.guardians.length" class="card p-4 text-sm muted">Data orang tua / wali belum tersedia.</p>
    </div>
  </div>
</template>
