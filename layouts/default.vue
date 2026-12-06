<script setup lang="ts">
const auth = useAuth()
const route = useRoute()
const notif = useNotifications()
onMounted(() => notif.start())
onBeforeUnmount(() => notif.stop())
const dot = (to: string) => to === '/tagihan' && notif.unread.value > 0
const items = computed(() => {
  const t = auth.me.value?.type
  const list: { to: string; label: string; icon: string }[] = []
  if (t === 'student') list.push({ to: '/', label: 'Beranda', icon: 'home' }, { to: '/tagihan', label: 'Tagihan', icon: 'receipt' }, { to: '/biodata', label: 'Biodata', icon: 'id' })
  if (t === 'teacher') {
    list.push({ to: '/guru', label: 'Beranda', icon: 'home' })
    // Menu kelas hanya untuk guru yang menjadi wali kelas.
    if (auth.me.value?.classrooms?.length) list.push({ to: '/kelas', label: 'Kelas saya', icon: 'users' }, { to: '/tagihan-kelas', label: 'Tagihan', icon: 'receipt' }, { to: '/absensi', label: 'Absensi', icon: 'clock' })
  }
  if (t === 'staff' || t === 'gate') list.push({ to: '/pemindai', label: 'Pemindai', icon: 'scan' }, { to: '/laporan', label: 'Laporan', icon: 'receipt' })
  list.push({ to: '/akun', label: 'Akun', icon: 'user' })
  return list
})

const active = (to: string) => to === '/' ? route.path === '/' : route.path === to || route.path.startsWith(to + '/') || (to === '/tagihan-kelas' && route.path.startsWith('/siswa'))

// Penjaga halaman: ketik URL langsung pun tetap ditolak (403) bila tidak berhak.
const perms = usePermissions()
const forbidden = computed(() => {
  const m = auth.me.value
  if (!m) return false // belum termuat; data sebenarnya tetap dijaga server
  const p = route.path
  const under = (base: string) => p === base || p.startsWith(base + '/')
  const isWali = !!m.classrooms?.length
  if (['/kelas', '/tagihan-kelas', '/absensi', '/siswa'].some(under)) return !(m.type === 'teacher' && isWali)
  if (['/guru', '/jurnal'].some(under)) return m.type !== 'teacher'
  if (under('/ulasan-hasil')) return m.type !== 'teacher'
  if (under('/ulasan')) return m.type !== 'student'
  if (under('/pantauan')) return !(m.type === 'teacher' && perms.can('journals.view'))
  if (['/pemindai', '/laporan'].some(under)) return !(m.type === 'staff' || m.type === 'gate')
  return false
})

const subtitle = computed(() => {
  const m = auth.me.value
  if (!m) return ''
  return m.type === 'student' ? `Siswa · ${m.student?.class ?? '-'}` : m.classrooms.length ? `Wali kelas ${m.classrooms.map((c) => c.name).join(', ')}` : 'Guru'
})
</script>

<template>
  <div class="min-h-dvh lg:flex">
    <!-- Laptop / layar lebar: sidebar -->
    <aside class="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-slate-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 lg:flex">
      <div class="px-2 py-3"><BrandMark /></div>
      <nav class="mt-4 flex flex-1 flex-col gap-1">
        <NuxtLink
          v-for="i in items" :key="i.to" :to="i.to"
          class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition"
          :class="active(i.to) ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300' : 'text-slate-600 hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-zinc-800'"
        >
          <Icon :name="i.icon" /> {{ i.label }}
          <span v-if="dot(i.to)" class="ml-auto h-2.5 w-2.5 rounded-full bg-rose-500" aria-label="Ada pembaruan" />
        </NuxtLink>
      </nav>
      <div class="border-t border-slate-200 pt-3 dark:border-zinc-800">
        <div class="truncate px-2 text-sm font-semibold">{{ auth.me.value?.name }}</div>
        <div class="truncate px-2 text-xs muted">{{ subtitle }}</div>
        <div class="mt-3 flex items-center gap-2">
          <button class="btn btn-ghost flex-1" @click="auth.logout()"><Icon name="logout" /> Keluar</button>
          <ThemeToggle />
        </div>
      </div>
    </aside>

    <div class="min-w-0 flex-1">
      <!-- HP: bilah atas ala aplikasi -->
      <header class="sticky top-0 z-20 border-b border-slate-200 bg-white/90 pt-[env(safe-area-inset-top)] backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/90 lg:hidden">
        <div class="flex h-14 items-center justify-between px-4">
          <BrandMark />
          <div class="flex items-center gap-1">
            <NotifBell v-if="auth.me.value?.type === 'student'" />
            <div class="max-w-[38vw] truncate px-1 text-right text-sm font-medium">{{ auth.me.value?.name }}</div>
            <NuxtLink to="/akun" aria-label="Akun"><Avatar :name="auth.me.value?.name" size="sm" /></NuxtLink>
          </div>
        </div>
      </header>

      <main class="mx-auto w-full max-w-4xl px-4 py-5 pb-28 lg:px-8 lg:py-8 lg:pb-10">
        <InstallBanner />
        <NoticeBar v-if="auth.me.value?.type === 'student'" />
        <div v-if="forbidden" class="card mx-auto mt-10 max-w-sm p-8 text-center">
          <div class="text-5xl font-extrabold text-rose-500">403</div>
          <p class="mt-2 font-semibold">Anda tidak punya akses ke halaman ini.</p>
          <p class="mt-1 text-sm muted">Hubungi admin bila Anda merasa seharusnya bisa membukanya.</p>
          <button type="button" class="btn btn-primary mt-5" @click="navigateTo(auth.me.value?.type === 'teacher' ? '/guru' : '/', { replace: true })">Kembali ke beranda</button>
        </div>
        <slot v-else />
      </main>

      <!-- HP: tab bawah -->
      <nav class="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95 lg:hidden">
        <div class="mx-auto flex max-w-md">
          <NuxtLink
            v-for="i in items" :key="i.to" :to="i.to"
            class="flex flex-1 flex-col items-center gap-0.5 py-2 text-xs font-medium"
            :class="active(i.to) ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-zinc-400'"
          >
            <span class="relative rounded-full px-5 py-1 transition" :class="active(i.to) ? 'bg-amber-500/15' : ''">
              <Icon :name="i.icon" />
              <span v-if="dot(i.to)" class="absolute right-3 top-0.5 h-2.5 w-2.5 rounded-full bg-rose-500" aria-label="Ada pembaruan" />
            </span>
            {{ i.label }}
          </NuxtLink>
        </div>
      </nav>
    </div>
  </div>
</template>