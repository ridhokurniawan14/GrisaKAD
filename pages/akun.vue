<script setup lang="ts">
import type { TeacherProfile } from '~/types'

useHead({ title: 'Akun · GrisaKAD' })

const auth = useAuth()
const cfg = useRuntimeConfig().public
const { $pwa } = useNuxtApp() as any

const m = computed(() => auth.me.value)
const tp = useLoad(async () => (auth.me.value?.type === 'teacher' ? (await auth.api<{ data: TeacherProfile }>('id', '/api/v1/me/teacher-profile')).data : null))
const bulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const fmtDate = (d: string | null) => { const x = /^(\d{4})-(\d{2})-(\d{2})/.exec(d ?? ''); return x ? `${Number(x[3])} ${bulan[Number(x[2]) - 1]} ${x[1]}` : '-' }
const roleText = computed(() => (m.value?.type === 'student' ? 'Siswa' : m.value?.classrooms.length ? 'Guru · Wali kelas' : 'Guru'))
const canInstall = computed(() => !!$pwa && $pwa.showInstallPrompt && !$pwa.isPWAInstalled)
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-xl font-bold">Akun</h1>

    <section class="card p-5">
      <div class="text-lg font-bold">{{ m?.name }}</div>
      <div class="text-sm muted">{{ roleText }}</div>
      <RoleBadges />
      <dl class="mt-4 space-y-2 text-sm">
        <div v-if="m?.student" class="flex justify-between"><dt class="muted">NISN</dt><dd class="font-medium">{{ m.student.nisn }}</dd></div>
        <div v-if="m?.student" class="flex justify-between"><dt class="muted">Kelas</dt><dd class="font-medium">{{ m.student.class ?? '-' }}</dd></div>
        <div v-for="c in m?.classrooms ?? []" :key="c.id" class="flex justify-between"><dt class="muted">Wali kelas</dt><dd class="font-medium">{{ c.name }}</dd></div>
      </dl>
    </section>

    <section v-if="m?.type === 'teacher'" class="card p-5">
      <div class="mb-3 flex items-center justify-between"><h2 class="text-sm font-bold">Biodata guru</h2><span class="text-[11px] muted">Hanya dapat dilihat</span></div>
      <div v-if="tp.loading.value && !tp.data.value" class="h-24 animate-pulse rounded bg-slate-100 dark:bg-zinc-800" />
      <p v-else-if="tp.error.value && !tp.data.value" class="text-sm text-rose-600 dark:text-rose-400">{{ tp.error.value }}</p>
      <dl v-else-if="tp.data.value" class="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <div class="col-span-2"><dt class="text-xs muted">Email aktif</dt><dd class="break-all font-medium">{{ tp.data.value.email ?? '-' }}</dd></div>
        <div><dt class="text-xs muted">NIP</dt><dd class="font-medium">{{ tp.data.value.nip ?? '-' }}</dd></div>
        <div><dt class="text-xs muted">NUPTK</dt><dd class="font-medium">{{ tp.data.value.nuptk ?? '-' }}</dd></div>
        <div><dt class="text-xs muted">Jenis kelamin</dt><dd class="font-medium">{{ tp.data.value.gender === 'L' ? 'Laki-laki' : tp.data.value.gender === 'P' ? 'Perempuan' : '-' }}</dd></div>
        <div><dt class="text-xs muted">No. HP</dt><dd class="font-medium">{{ tp.data.value.phone ?? '-' }}</dd></div>
        <div class="col-span-2"><dt class="text-xs muted">Tempat, tanggal lahir</dt><dd class="font-medium">{{ tp.data.value.birth_place ?? '-' }}, {{ fmtDate(tp.data.value.birth_date) }}</dd></div>
        <div><dt class="text-xs muted">Status kepegawaian</dt><dd class="font-medium">{{ tp.data.value.employment_status ?? '-' }}</dd></div>
        <div><dt class="text-xs muted">Tugas tambahan</dt><dd class="font-medium">{{ tp.data.value.additional_duty ?? '-' }}</dd></div>
      </dl>
      <p class="mt-3 text-[11px] muted">Ada data yang keliru? Hubungi admin sekolah.</p>
    </section>

    <section class="card divide-y divide-slate-100 dark:divide-zinc-800">
      <NuxtLink v-if="m?.type === 'student'" to="/foto" class="flex items-center gap-3 p-4 text-sm font-medium hover:bg-slate-50 dark:hover:bg-zinc-800/60">
        <Icon name="user" /> Foto profil
      </NuxtLink>
      <a :href="`${cfg.grisaidUrl}/akun/ganti-password`" target="_blank" rel="noopener" class="flex items-center gap-3 p-4 text-sm font-medium hover:bg-slate-50 dark:hover:bg-zinc-800/60">
        <Icon name="key" /> Ganti password (di GrisaID)
      </a>
      <button v-if="canInstall" class="flex w-full items-center gap-3 p-4 text-left text-sm font-medium hover:bg-slate-50 dark:hover:bg-zinc-800/60" @click="$pwa.install()">
        <Icon name="download" /> Pasang di layar utama
      </button>
    </section>

    <section class="card p-4">
      <div class="mb-3 text-sm font-semibold">Tampilan</div>
      <ThemeSwitch />
    </section>

    <p class="px-1 text-xs muted">Di iPhone: ketuk tombol Bagikan lalu pilih “Tambah ke Layar Utama”.</p>

    <button class="btn btn-ghost w-full" @click="auth.logout()"><Icon name="logout" /> Keluar</button>
  </div>
</template>
