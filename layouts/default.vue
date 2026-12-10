<script setup lang="ts">
const auth = useAuth()
const route = useRoute()
const notif = useNotifications()
onMounted(() => notif.start())
onBeforeUnmount(() => notif.stop())
const dot = (to: string) => to === '/tagihan' && notif.unread.value > 0
const perms = usePermissions()

interface Item { to: string; label: string; icon: string }

// ---- Daftar menu lengkap (sidebar laptop + lembar "Menu" di HP) & pilihan tab bawah HP ----
const nav = computed(() => {
  const m = auth.me.value as any
  const t = m?.type as string | undefined
  const duty = !!m?.gate_duty
  const wali = !!m?.classrooms?.length
  const bk = perms.can('reports.handle') || perms.can('reports.view')
  const I = (to: string, label: string, icon: string): Item => ({ to, label, icon })

  const home = t === 'teacher' ? I('/guru', 'Beranda', 'home') : I('/', 'Beranda', 'home')
  const akun = I('/akun', 'Akun', 'user')
  const lapor = I('/lapor', 'Lapor', 'megaphone')
  const bkItem = I('/bk', 'Laporan BK', 'megaphone')
  const pemindai = I('/pemindai', 'Pemindai', 'scan')

  if (t === 'student') {
    const qr = I('/absen', 'QR Absen', 'scan')
    const all: Item[] = [home, I('/tagihan', 'Tagihan', 'receipt'), qr, lapor, I('/jadwal', 'Jadwal', 'clock'), I('/kalender', 'Kalender', 'clock'), I('/pengumuman', 'Pengumuman', 'megaphone'), I('/ulasan', 'Ulasan guru', 'chat'), I('/poin', 'Poin saya', 'id'), I('/kartu', 'Kartu pelajar', 'id'), I('/biodata', 'Biodata', 'id'), I('/tagihan#riwayat', 'Riwayat bayar', 'receipt')]
    if (duty) all.push(pemindai)
    all.push(akun)
    return { all, left: [home, I('/tagihan', 'Tagihan', 'receipt')], center: qr, right: [lapor] }
  }

  if (t === 'teacher') {
    const jurnal = I('/jurnal', 'Jurnal', 'clock')
    const all: Item[] = [home, I('/jadwal', 'Jadwal', 'clock'), jurnal]
    if (wali) all.push(I('/kelas', 'Kelas saya', 'users'), I('/tagihan-kelas', 'Tagihan kelas', 'receipt'), I('/absensi', 'Absensi', 'clock'))
    all.push(I('/ulasan-hasil', 'Ulasan guru', 'chat'))
    if (perms.can('journals.view')) all.push(I('/pantauan', 'Pantauan jurnal', 'clock'))
    if (!perms.can('reports.handle')) all.push(lapor) // BK tidak perlu melapor ke dirinya sendiri
    if (bk) all.push(bkItem)
    if (perms.can('discipline.manage') || perms.can('discipline.view')) all.push(I('/poin', 'Poin siswa', 'id'))
    else if (wali) all.push(I('/poin', 'Poin kelas', 'id'))
    if (duty) all.push(pemindai)
    all.push(I('/kalender', 'Kalender', 'clock'), I('/pengumuman', 'Pengumuman', 'megaphone'), akun)
    return { all, left: [home, wali ? I('/kelas', 'Kelas saya', 'users') : I('/jadwal', 'Jadwal', 'clock')], center: jurnal, right: [bk ? bkItem : lapor] }
  }

  // staf / petugas gerbang
  const rekap = I('/laporan', 'Rekap Gerbang', 'receipt')
  return { all: [pemindai, rekap, akun], left: [rekap], center: pemindai, right: [akun] }
})

const items = computed(() => nav.value.all) // sidebar laptop
const shown = computed(() => new Set([...nav.value.left, nav.value.center, ...nav.value.right].map((i) => i.to)))
const overflow = computed(() => nav.value.all.filter((i) => !shown.value.has(i.to)))

const active = (to: string) => {
  const p = to.split('#')[0]
  return p === '/' ? route.path === '/' : route.path === p || route.path.startsWith(p + '/') || (p === '/tagihan-kelas' && route.path.startsWith('/siswa'))
}
const menuActive = computed(() => overflow.value.some((i) => active(i.to)))

const sheet = ref(false)
watch(() => route.fullPath, () => { sheet.value = false })
watch(sheet, (o) => { if (import.meta.client) document.body.style.overflow = o ? 'hidden' : '' })
onBeforeUnmount(() => { if (import.meta.client) document.body.style.overflow = '' })

// Penjaga halaman: ketik URL langsung pun tetap ditolak (403) bila tidak berhak.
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
  if (under('/lapor')) return !(m.type === 'student' || (m.type === 'teacher' && !perms.can('reports.handle')))
  if (under('/poin')) return !(m.type === 'student' || (m.type === 'teacher' && (isWali || perms.can('discipline.manage') || perms.can('discipline.view'))))
  if (under('/bk')) return !(perms.can('reports.handle') || perms.can('reports.view'))
  if (under('/pantauan')) return !(m.type === 'teacher' && perms.can('journals.view'))
  if (under('/pemindai')) return !(m.type === 'staff' || m.type === 'gate' || !!(m as any).gate_duty)
  if (under('/laporan')) return !(m.type === 'staff' || m.type === 'gate')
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
      <nav class="mt-4 flex flex-1 flex-col gap-1 overflow-y-auto">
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

      <!-- HP: tab bawah — maksimal 5, tombol utama di tengah -->
      <nav class="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95 lg:hidden">
        <div class="mx-auto flex max-w-md items-end px-1">
          <NuxtLink
            v-for="i in nav.left" :key="i.to" :to="i.to"
            class="flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium"
            :class="active(i.to) ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-zinc-400'"
          >
            <span class="relative"><Icon :name="i.icon" /><span v-if="dot(i.to)" class="absolute -right-1 -top-0.5 h-2.5 w-2.5 rounded-full bg-rose-500" aria-label="Ada pembaruan" /></span>
            {{ i.label }}
          </NuxtLink>

          <NuxtLink :to="nav.center.to" class="flex flex-1 flex-col items-center gap-0.5 pb-2 text-[11px] font-semibold" :class="active(nav.center.to) ? 'text-amber-600 dark:text-amber-400' : 'text-slate-600 dark:text-zinc-300'">
            <span class="-mt-6 flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-amber-500 text-white shadow-lg transition active:scale-95 dark:border-zinc-900"><Icon :name="nav.center.icon" class="!h-6 !w-6" /></span>
            {{ nav.center.label }}
          </NuxtLink>

          <NuxtLink
            v-for="i in nav.right" :key="i.to" :to="i.to"
            class="flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium"
            :class="active(i.to) ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-zinc-400'"
          >
            <Icon :name="i.icon" />{{ i.label }}
          </NuxtLink>

          <button v-if="overflow.length" type="button" class="flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium" :class="sheet || menuActive ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-zinc-400'" @click="sheet = true">
            <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke-width="1.7" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5" /></svg>
            Menu
          </button>
        </div>
      </nav>

      <!-- HP: lembar Menu -->
      <Teleport to="body">
        <div v-if="sheet" class="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 lg:hidden" role="dialog" aria-modal="true" @click.self="sheet = false">
          <div class="w-full max-w-md rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl dark:bg-zinc-900">
            <div class="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-300 dark:bg-zinc-700" />
            <div class="grid grid-cols-3 gap-2">
              <NuxtLink
                v-for="i in overflow" :key="i.to" :to="i.to"
                class="flex flex-col items-center gap-1.5 rounded-2xl px-2 py-3 text-center text-xs font-medium"
                :class="active(i.to) ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300' : 'bg-slate-50 text-slate-700 dark:bg-zinc-800 dark:text-zinc-200'"
              >
                <Icon :name="i.icon" class="!h-6 !w-6" />{{ i.label }}
              </NuxtLink>
            </div>
            <div class="mt-4 flex items-center gap-2">
              <button class="btn btn-ghost flex-1" @click="auth.logout()"><Icon name="logout" /> Keluar</button>
              <ThemeToggle />
            </div>
          </div>
        </div>
      </Teleport>
    </div>
  </div>
</template>