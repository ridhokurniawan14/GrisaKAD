<script setup lang="ts">
import type { ClassBills, ClassDash } from '~/types'

useHead({ title: 'Beranda guru · GrisaKAD' })

const auth = useAuth()
const anns = useAnnouncements()
const annList = ref<any[]>([])
onMounted(async () => { try { annList.value = (await anns.fetchAll()).slice(0, 3) } catch { /* disembunyikan */ } })
const annUnread = computed(() => annList.value.filter(anns.isUnread).length)

const dash = useLoad(async () => (await auth.api<{ data: ClassDash[] }>('id', '/api/v1/me/class-dashboard')).data)
const bills = useLoad(async () => (await auth.api<{ data: ClassBills[] }>('pay', '/api/v1/me/classes')).data)
const reload = () => { dash.load(); bills.load() }
const loading = computed(() => dash.loading.value || bills.loading.value)
const updatedAt = computed(() => dash.updatedAt.value ?? bills.updatedAt.value)

const picked = ref(0)
const d = computed(() => dash.data.value?.[picked.value] ?? null)
const b = computed(() => bills.data.value?.find((x) => x.class.name === d.value?.class.name) ?? null)

const pct = (n: number, t: number) => (t ? Math.round((n / t) * 100) : 0)
const present = computed(() => (d.value ? d.value.today.present + d.value.today.late : 0))

const bs = computed(() => {
  const list = b.value?.students ?? []
  const c = { lunas: 0, sebagian: 0, belum: 0, none: 0 }
  list.forEach((s) => { if (s.status === 'lunas') c.lunas++; else if (s.status === 'sebagian') c.sebagian++; else if (s.status === 'belum') c.belum++; else c.none++ })
  const net = list.reduce((a, s) => a + s.total.bill - s.total.discount, 0)
  const paid = list.reduce((a, s) => a + s.total.paid, 0)
  const remaining = list.reduce((a, s) => a + s.total.remaining, 0)
  return { ...c, net, paid, remaining, pctPaid: net > 0 ? Math.min(100, Math.round((paid / net) * 100)) : 0 }
})

const hari = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
const dayName = (iso: string) => hari[new Date(iso + 'T00:00:00').getDay()]
const showAbsent = ref(false)
</script>

<template>
  <div class="space-y-4">
    <div>
      <p class="text-sm muted">{{ salamWaktu() }},</p>
      <h1 class="truncate text-2xl font-extrabold tracking-tight">{{ auth.me.value?.name }}</h1>
    </div>
    
    <JadwalCard />
    <JurnalCard />
    <PantauanCard />
    <ReminderCard />
    <AlertCard />
    <UlasanCard />
    <AgendaCard />
    <section v-if="annList.length" class="card border-2" :class="annUnread ? '!border-amber-400' : ''">
      <NuxtLink to="/pengumuman" class="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 dark:border-zinc-800">
        <span class="flex items-center gap-2 text-sm font-bold"><Icon name="megaphone" /> Pengumuman
          <span v-if="annUnread" class="rounded-full bg-emerald-500 px-2 py-0.5 text-[11px] font-bold text-white">{{ annUnread }} baru</span></span>
        <span class="text-xs font-semibold text-amber-700 dark:text-amber-300">Lihat semua</span>
      </NuxtLink>
      <ul class="divide-y divide-slate-100 dark:divide-zinc-800">
        <li v-for="a in annList" :key="a.id"><NuxtLink to="/pengumuman" class="block px-4 py-3 text-sm">
          <div class="flex items-center gap-2 font-semibold"><span v-if="anns.isUnread(a)" class="h-2 w-2 shrink-0 rounded-full bg-emerald-500" /><span class="truncate">{{ a.title }}</span></div>
          <div class="mt-0.5 line-clamp-2 text-xs muted">{{ a.body }}</div>
        </NuxtLink></li>
      </ul>
    </section>

    <LoadBar v-if="loading || dash.data.value?.length" :loading="loading" :updated-at="updatedAt" @refresh="reload()" />

    <Skeleton v-if="dash.loading.value && !dash.data.value" />
    <div v-else-if="dash.error.value && !dash.data.value" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ dash.error.value }}</div>
    <!-- Guru yang bukan wali kelas: tidak ada kartu kelas (bukan kesalahan). -->

    <template v-else-if="d">
      <div v-if="dash.data.value!.length > 1" class="flex gap-2 overflow-x-auto">
        <button v-for="(c, i) in dash.data.value" :key="c.class.id" class="btn btn-ghost whitespace-nowrap" :class="{ '!border-amber-500 !text-amber-700 dark:!text-amber-300': i === picked }" @click="picked = i">{{ c.class.name }}</button>
      </div>

      <!-- Siswa -->
      <NuxtLink to="/kelas" class="card block p-5 transition hover:border-amber-400/60">
        <div class="flex items-baseline justify-between"><div class="text-xs uppercase tracking-wide muted">Kelas {{ d.class.name }}</div><span class="text-xs font-semibold text-amber-700 dark:text-amber-300">Lihat siswa</span></div>
        <div class="mt-2 grid grid-cols-3 gap-3 text-center">
          <div><div class="text-2xl font-extrabold">{{ d.total }}</div><div class="text-xs muted">Siswa</div></div>
          <div><div class="text-2xl font-extrabold text-sky-600 dark:text-sky-400">{{ d.male }}</div><div class="text-xs muted">Laki-laki · {{ pct(d.male, d.total) }}%</div></div>
          <div><div class="text-2xl font-extrabold text-pink-600 dark:text-pink-400">{{ d.female }}</div><div class="text-xs muted">Perempuan · {{ pct(d.female, d.total) }}%</div></div>
        </div>
        <div v-if="d.parent_numbers < d.total" class="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
          {{ d.total - d.parent_numbers }} siswa belum punya nomor WhatsApp orang tua. Ketuk untuk melengkapi.
        </div>
        <div v-else class="mt-3 text-xs text-emerald-700 dark:text-emerald-300">Nomor orang tua seluruh siswa sudah lengkap ✓</div>
      </NuxtLink>

      <!-- Absensi -->
      <section class="card p-5">
        <div class="flex items-baseline justify-between"><div class="text-xs uppercase tracking-wide muted">Absensi gerbang hari ini</div><NuxtLink to="/absensi" class="text-xs font-semibold text-amber-700 dark:text-amber-300">Rekap lengkap</NuxtLink></div>
        <div class="mt-2 flex items-end justify-between">
          <div class="text-3xl font-extrabold">{{ pct(present, d.total) }}<span class="text-lg">%</span></div>
          <div class="text-right text-xs muted">{{ present }} dari {{ d.total }} siswa sudah masuk</div>
        </div>
        <div class="mt-2 flex h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
          <div class="bg-emerald-500" :style="{ width: pct(d.today.present, d.total) + '%' }" /><div class="bg-amber-500" :style="{ width: pct(d.today.late, d.total) + '%' }" />
        </div>
        <div class="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
          <div><div class="font-extrabold text-emerald-600 dark:text-emerald-400">{{ d.today.present }}</div><div class="text-xs muted">Hadir</div></div>
          <div><div class="font-extrabold text-amber-600 dark:text-amber-400">{{ d.today.late }}</div><div class="text-xs muted">Terlambat</div></div>
          <div><div class="font-extrabold text-rose-600 dark:text-rose-400">{{ d.today.absent.length }}</div><div class="text-xs muted">Belum absen</div></div>
        </div>

        <button v-if="d.today.absent.length" class="mt-3 text-xs font-semibold text-amber-700 dark:text-amber-300" @click="showAbsent = !showAbsent">{{ showAbsent ? 'Sembunyikan' : 'Lihat' }} siswa yang belum absen</button>
        <ul v-if="showAbsent" class="mt-2 grid gap-1 text-sm sm:grid-cols-2"><li v-for="n in d.today.absent" :key="n" class="truncate rounded-lg bg-slate-50 px-3 py-1.5 dark:bg-zinc-800/60">{{ n }}</li></ul>

        <div class="mt-4 border-t border-slate-100 pt-3 dark:border-zinc-800">
          <div class="mb-2 text-xs muted">Kehadiran 7 hari terakhir</div>
          <div class="flex items-end justify-between gap-1.5">
            <div v-for="w in d.week" :key="w.date" class="flex flex-1 flex-col items-center gap-1">
              <span class="text-[10px] font-semibold">{{ w.rate }}%</span>
              <div class="flex h-16 w-full items-end overflow-hidden rounded-md bg-slate-100 dark:bg-zinc-800"><div class="w-full rounded-md bg-emerald-500" :style="{ height: Math.max(w.rate, 3) + '%' }" /></div>
              <span class="text-[10px] muted">{{ dayName(w.date) }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Tagihan -->
      <NuxtLink to="/tagihan-kelas" class="card block p-5 transition hover:border-amber-400/60">
        <div class="flex items-baseline justify-between"><div class="text-xs uppercase tracking-wide muted">Tagihan kelas</div><span class="text-xs font-semibold text-amber-700 dark:text-amber-300">Rincian</span></div>
        <template v-if="b">
          <div class="mt-2 text-2xl font-extrabold tracking-tight" :class="bs.remaining > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'">{{ bs.remaining > 0 ? rp(bs.remaining) : 'Lunas semua' }}</div>
          <div class="text-xs muted">{{ bs.remaining > 0 ? 'total sisa tagihan kelas' : 'tidak ada sisa tagihan' }}</div>
          <div class="mt-3 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800"><div class="h-full rounded-full bg-emerald-500" :style="{ width: bs.pctPaid + '%' }" /></div>
          <div class="mt-1.5 flex justify-between text-xs muted"><span>Terbayar {{ rp(bs.paid) }}</span><span>{{ bs.pctPaid }}%</span></div>
          <div class="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
            <div><div class="font-extrabold text-emerald-600 dark:text-emerald-400">{{ bs.lunas }}</div><div class="text-xs muted">Lunas</div></div>
            <div><div class="font-extrabold text-amber-600 dark:text-amber-400">{{ bs.sebagian }}</div><div class="text-xs muted">Sebagian</div></div>
            <div><div class="font-extrabold text-rose-600 dark:text-rose-400">{{ bs.belum }}</div><div class="text-xs muted">Belum bayar</div></div>
          </div>
        </template>
        <p v-else-if="bills.error.value" class="mt-2 text-sm text-rose-600 dark:text-rose-400">{{ bills.error.value }}</p>
        <div v-else class="mt-2 h-8 w-40 animate-pulse rounded bg-slate-100 dark:bg-zinc-800" />
      </NuxtLink>
    </template>
  </div>
</template>
