<script setup lang="ts">
useHead({ title: 'Akun · GrisaKAD' })

const auth = useAuth()
const cfg = useRuntimeConfig().public
const { $pwa } = useNuxtApp() as any

const m = computed(() => auth.me.value)
const roleText = computed(() => (m.value?.type === 'student' ? 'Siswa' : m.value?.classrooms.length ? 'Guru · Wali kelas' : 'Guru'))
const canInstall = computed(() => !!$pwa && $pwa.showInstallPrompt && !$pwa.isPWAInstalled)
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-xl font-bold">Akun</h1>

    <section class="card p-5">
      <div class="text-lg font-bold">{{ m?.name }}</div>
      <div class="text-sm muted">{{ roleText }}</div>
      <dl class="mt-4 space-y-2 text-sm">
        <div v-if="m?.student" class="flex justify-between"><dt class="muted">NISN</dt><dd class="font-medium">{{ m.student.nisn }}</dd></div>
        <div v-if="m?.student" class="flex justify-between"><dt class="muted">Kelas</dt><dd class="font-medium">{{ m.student.class ?? '-' }}</dd></div>
        <div v-for="c in m?.classrooms ?? []" :key="c.id" class="flex justify-between"><dt class="muted">Wali kelas</dt><dd class="font-medium">{{ c.name }}</dd></div>
      </dl>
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
