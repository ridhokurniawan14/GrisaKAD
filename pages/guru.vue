<script setup lang="ts">
import type { ClassBills, ClassDash } from '~/types'

useHead({ title: 'Beranda guru · GrisaKAD' })

const auth = useAuth()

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
const remaining = computed(() => (b.value?.students ?? []).reduce((a, s) => a + s.total.remaining, 0))
</script>

<template>
  <div class="space-y-3">
    <div>
      <p class="text-sm muted">{{ salamWaktu() }},</p>
      <h1 class="truncate text-2xl font-extrabold leading-tight tracking-tight">{{ auth.me.value?.name }}</h1>
    </div>

    <!-- Hal yang butuh perhatian (hanya muncul bila ada) -->
    <JurnalCard />
    <PiketCard />
    <LaporCard />
    <PoinCard />
    <PantauanCard />
    <ReminderCard />
    <PengumumanCard />

    <JadwalCard />
    <AlertCard />

    <Skeleton v-if="dash.loading.value && !dash.data.value" />
    <div v-else-if="dash.error.value && !dash.data.value" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ dash.error.value }}</div>

    <!-- Wali kelas: ringkasan satu kartu; rincian ada di halaman masing-masing. -->
    <template v-else-if="d">
      <div v-if="dash.data.value!.length > 1" class="flex gap-2 overflow-x-auto">
        <button v-for="(c, i) in dash.data.value" :key="c.class.id" class="btn btn-ghost whitespace-nowrap" :class="{ '!border-amber-500 !text-amber-700 dark:!text-amber-300': i === picked }" @click="picked = i">{{ c.class.name }}</button>
      </div>

      <section class="card p-4">
        <div class="mb-3 text-xs uppercase tracking-wide muted">Kelas {{ d.class.name }}</div>
        <div class="grid grid-cols-3 gap-2 text-center">
          <NuxtLink to="/kelas" class="rounded-xl bg-slate-50 px-2 py-3 dark:bg-zinc-800/60">
            <div class="text-xl font-extrabold">{{ d.total }}</div><div class="text-[11px] muted">Siswa</div>
          </NuxtLink>
          <NuxtLink to="/absensi" class="rounded-xl bg-slate-50 px-2 py-3 dark:bg-zinc-800/60">
            <div class="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">{{ pct(present, d.total) }}%</div><div class="text-[11px] muted">Hadir hari ini<template v-if="d.today.absent.length"> · {{ d.today.absent.length }} belum</template></div>
          </NuxtLink>
          <NuxtLink to="/tagihan-kelas" class="rounded-xl bg-slate-50 px-2 py-3 dark:bg-zinc-800/60">
            <div class="truncate text-base font-extrabold leading-7" :class="remaining > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'">{{ b ? (remaining > 0 ? rp(remaining) : 'Lunas') : '…' }}</div><div class="text-[11px] muted">Sisa tagihan</div>
          </NuxtLink>
        </div>
        <NuxtLink v-if="d.parent_numbers < d.total" to="/kelas" class="mt-3 block rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
          {{ d.total - d.parent_numbers }} siswa belum punya nomor WhatsApp orang tua · ketuk untuk melengkapi
        </NuxtLink>
      </section>
    </template>

    <AgendaCard />

    <LoadBar v-if="loading || dash.data.value?.length" :loading="loading" :updated-at="updatedAt" @refresh="reload()" />
  </div>
</template>
