<script setup lang="ts">
import type { PaymentRow, Profile, StudentBills } from '~/types'

useHead({ title: 'Beranda · GrisaKAD' })

const auth = useAuth()
const m = auth.me.value

// Guru langsung ke kelasnya.
if (m?.type === 'teacher') await navigateTo('/kelas', { replace: true })

const isStudent = m?.type === 'student'
const photo = usePhoto()

// Tiga bagian dimuat sendiri-sendiri: kalau salah satu gagal, yang lain tetap tampil.
const profile = useLoad(async () => (await auth.api<{ data: Profile }>('id', '/api/v1/me/profile')).data)
const bills = useLoad(async () => (await auth.api<{ data: StudentBills }>('pay', '/api/v1/me/bills')).data)
const payments = useLoad(async () => (await auth.api<{ data: PaymentRow[] }>('pay', '/api/v1/me/payments')).data)

const last = computed(() => payments.data.value?.[0] ?? null)
const net = computed(() => (bills.data.value ? bills.data.value.total.bill - bills.data.value.total.discount : 0))
const pct = computed(() => (net.value > 0 ? Math.min(100, Math.round(((bills.data.value?.total.paid ?? 0) / net.value) * 100)) : 0))

const reloadAll = () => { profile.load(); bills.load(); payments.load() }
const loading = computed(() => profile.loading.value || bills.loading.value || payments.loading.value)
const updatedAt = computed(() => profile.updatedAt.value ?? bills.updatedAt.value)
</script>

<template>
  <div v-if="!isStudent" class="card p-6 text-center">
    <p class="font-semibold">Akun ini belum memiliki halaman di GrisaKAD.</p>
    <p class="mt-1 text-sm muted">Hubungi admin sekolah bila seharusnya akun ini bisa mengakses.</p>
  </div>

  <div v-else class="space-y-4">
    <div class="flex items-center gap-3">
      <Avatar :name="auth.me.value?.name" size="md" />
      <div class="min-w-0">
        <p class="text-sm muted">{{ salamWaktu() }},</p>
        <h1 class="truncate text-2xl font-extrabold tracking-tight">{{ namaDepan(auth.me.value?.name) }}</h1>
      </div>
    </div>
    <NuxtLink v-if="photo.status.value && !photo.status.value.approved && !photo.status.value.pending" to="/foto" class="block rounded-2xl border border-amber-300/60 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
      <div class="font-semibold">Tambahkan foto profil</div>
      <p class="mt-0.5 text-xs">Foto dipakai di kartu pelajar digital. Ketuk untuk mengunggah.</p>
    </NuxtLink>
    <LoadBar :loading="loading" :updated-at="updatedAt" @refresh="reloadAll()" />

    <!-- Kelas -->
    <section class="card p-5">
      <div class="flex items-center gap-4">
        <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300"><Icon name="users" /></div>
        <div class="min-w-0">
          <div class="text-xs uppercase tracking-wide muted">Kelas saya</div>
          <div class="truncate text-lg font-bold">{{ profile.data.value?.class ?? auth.me.value?.student?.class ?? 'Belum ada kelas' }}</div>
          <div v-if="profile.data.value?.major" class="truncate text-sm muted">{{ profile.data.value.major }}</div>
        </div>
      </div>
      <dl class="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-sm dark:border-zinc-800">
        <div><dt class="text-xs muted">Wali kelas</dt><dd class="font-medium">{{ profile.data.value?.homeroom ?? (profile.loading.value ? '…' : '—') }}</dd></div>
        <div><dt class="text-xs muted">Tahun ajaran</dt><dd class="font-medium">{{ profile.data.value?.academic_year ?? bills.data.value?.academic_year?.code ?? (profile.loading.value ? '…' : '—') }}</dd></div>
      </dl>
    </section>

    <!-- Tagihan -->
    <NuxtLink to="/tagihan" class="card block p-5 transition hover:border-amber-400/60">
      <div class="flex items-center justify-between">
        <div class="text-xs uppercase tracking-wide muted">Tagihan</div>
        <StatusBadge v-if="bills.data.value" :status="bills.data.value.status" />
      </div>
      <template v-if="bills.data.value && bills.data.value.status !== 'tidak_ada_tagihan'">
        <div class="mt-2 text-2xl font-extrabold tracking-tight" :class="bills.data.value.total.remaining > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'">
          {{ bills.data.value.total.remaining > 0 ? rp(bills.data.value.total.remaining) : 'Lunas' }}
        </div>
        <div class="text-xs muted">{{ bills.data.value.total.remaining > 0 ? 'sisa yang harus dibayar' : 'semua tagihan sudah terbayar' }}</div>
        <div class="mt-3 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800"><div class="h-full rounded-full bg-emerald-500" :style="{ width: pct + '%' }" /></div>
        <div class="mt-1.5 flex justify-between text-xs muted"><span>Terbayar {{ rp(bills.data.value.total.paid) }}</span><span>{{ pct }}%</span></div>
      </template>
      <p v-else-if="bills.data.value" class="mt-2 text-sm muted">Belum ada tagihan untuk tahun ajaran ini.</p>
      <p v-else-if="bills.error.value" class="mt-2 text-sm text-rose-600 dark:text-rose-400">{{ bills.error.value }}</p>
      <div v-else class="mt-2 h-8 w-40 animate-pulse rounded bg-slate-100 dark:bg-zinc-800" />
    </NuxtLink>

    <!-- Pembayaran terakhir -->
    <NuxtLink to="/riwayat" class="card flex items-center justify-between gap-3 p-5 transition hover:border-amber-400/60">
      <div class="min-w-0">
        <div class="text-xs uppercase tracking-wide muted">Pembayaran terakhir</div>
        <template v-if="last">
          <div class="mt-1 font-semibold">{{ tanggal(last.paid_at) }}</div>
          <div class="truncate text-xs muted">{{ last.method_label }}<template v-if="last.status === 'menunggu'"> · Menunggu verifikasi</template></div>
        </template>
        <div v-else-if="payments.data.value" class="mt-1 text-sm muted">Belum ada pembayaran tercatat.</div>
        <div v-else-if="payments.error.value" class="mt-1 text-sm text-rose-600 dark:text-rose-400">{{ payments.error.value }}</div>
        <div v-else class="mt-1 h-5 w-32 animate-pulse rounded bg-slate-100 dark:bg-zinc-800" />
      </div>
      <div v-if="last" class="shrink-0 text-right text-lg font-extrabold">{{ rp(last.amount) }}</div>
    </NuxtLink>

    <!-- Jalan pintas -->
    <div class="grid grid-cols-2 gap-3">
      <NuxtLink to="/biodata" class="card flex items-center gap-3 p-4 text-sm font-semibold transition hover:border-amber-400/60"><Icon name="id" /> Biodata</NuxtLink>
      <NuxtLink to="/riwayat" class="card flex items-center gap-3 p-4 text-sm font-semibold transition hover:border-amber-400/60"><Icon name="clock" /> Riwayat</NuxtLink>
    </div>
  </div>
</template>
