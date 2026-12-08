<script setup lang="ts">
import type { Profile, StudentBills } from '~/types'

useHead({ title: 'Beranda · GrisaKAD' })

const auth = useAuth()
const m = auth.me.value

// Guru ke berandanya sendiri; petugas ke pemindai.
if (m?.type === 'teacher') await navigateTo('/guru', { replace: true })
if (m?.type === 'staff' || m?.type === 'gate') await navigateTo('/pemindai', { replace: true })

const isStudent = m?.type === 'student'
const photo = usePhoto()

// Dimuat sendiri-sendiri: kalau salah satu gagal, yang lain tetap tampil.
const profile = useLoad(async () => (await auth.api<{ data: Profile }>('id', '/api/v1/me/profile')).data)
const bills = useLoad(async () => (await auth.api<{ data: StudentBills }>('pay', '/api/v1/me/bills')).data)

const net = computed(() => (bills.data.value ? bills.data.value.total.bill - bills.data.value.total.discount : 0))
const pct = computed(() => (net.value > 0 ? Math.min(100, Math.round(((bills.data.value?.total.paid ?? 0) / net.value) * 100)) : 0))

const reloadAll = () => { profile.load(); bills.load() }
const loading = computed(() => profile.loading.value || bills.loading.value)
const updatedAt = computed(() => profile.updatedAt.value ?? bills.updatedAt.value)
const kelas = computed(() => profile.data.value?.class ?? auth.me.value?.student?.class ?? '')
</script>

<template>
  <div v-if="!isStudent" class="card p-6 text-center">
    <p class="font-semibold">Akun ini belum memiliki halaman di GrisaKAD.</p>
    <p class="mt-1 text-sm muted">Hubungi admin sekolah bila seharusnya akun ini bisa mengakses.</p>
  </div>

  <div v-else class="space-y-3">
    <div class="flex items-center gap-3">
      <Avatar :name="auth.me.value?.name" size="md" />
      <div class="min-w-0">
        <p class="text-sm muted">{{ salamWaktu() }},</p>
        <h1 class="truncate text-2xl font-extrabold leading-tight tracking-tight">{{ namaDepan(auth.me.value?.name) }}</h1>
        <p class="truncate text-xs muted">{{ kelas || 'Belum ada kelas' }}<template v-if="profile.data.value?.homeroom"> · Wali: {{ profile.data.value.homeroom }}</template></p>
      </div>
    </div>

    <NuxtLink v-if="photo.status.value && !photo.status.value.approved && !photo.status.value.pending" to="/foto" class="block rounded-2xl border border-amber-300/60 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
      <span class="font-semibold">Tambahkan foto profil</span> <span class="text-xs">· dipakai di kartu pelajar digital</span>
    </NuxtLink>

    <!-- Hal yang butuh perhatian (hanya muncul bila ada) -->
    <PiketCard />
    <ReminderCard />
    <UlasanCard />
    <PoinCard />
    <PengumumanCard />

    <JadwalCard />

    <!-- Tagihan -->
    <NuxtLink to="/tagihan" class="card block p-4 transition hover:border-amber-400/60">
      <div class="flex items-center justify-between">
        <div class="text-xs uppercase tracking-wide muted">Tagihan</div>
        <StatusBadge v-if="bills.data.value" :status="bills.data.value.status" />
      </div>
      <template v-if="bills.data.value && bills.data.value.status !== 'tidak_ada_tagihan'">
        <div class="mt-1 flex items-baseline justify-between gap-2">
          <div class="text-2xl font-extrabold tracking-tight" :class="bills.data.value.total.remaining > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'">{{ bills.data.value.total.remaining > 0 ? rp(bills.data.value.total.remaining) : 'Lunas' }}</div>
          <div class="text-xs muted">{{ bills.data.value.total.remaining > 0 ? 'sisa tagihan' : 'semua terbayar' }}</div>
        </div>
        <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800"><div class="h-full rounded-full bg-emerald-500" :style="{ width: pct + '%' }" /></div>
        <div class="mt-1 flex justify-between text-xs muted"><span>Terbayar {{ rp(bills.data.value.total.paid) }}</span><span>{{ pct }}%</span></div>
      </template>
      <p v-else-if="bills.data.value" class="mt-1 text-sm muted">Belum ada tagihan untuk tahun ajaran ini.</p>
      <p v-else-if="bills.error.value" class="mt-1 text-sm text-rose-600 dark:text-rose-400">{{ bills.error.value }}</p>
      <div v-else class="mt-2 h-8 w-40 animate-pulse rounded bg-slate-100 dark:bg-zinc-800" />
    </NuxtLink>

    <AgendaCard />

    <LoadBar :loading="loading" :updated-at="updatedAt" @refresh="reloadAll()" />
  </div>
</template>
