<script setup lang="ts">
import type { JadwalData } from '~/types/jadwal'

const auth = useAuth()
const sch = useLoad(async () => (await auth.api<{ data: JadwalData }>('id', '/api/v1/me/schedule')).data)
const d = computed(() => sch.data.value)

const now = ref(new Date())
let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => { timer = setInterval(() => { now.value = new Date() }, 30_000) })
onBeforeUnmount(() => timer && clearInterval(timer))

const hhmm = computed(() => `${String(now.value.getHours()).padStart(2, '0')}:${String(now.value.getMinutes()).padStart(2, '0')}`)
const lessons = computed(() => (d.value?.days.find((x) => x.iso === d.value!.today_iso)?.items ?? []).filter((i) => i.type === 'lesson' && i.subject))
const current = computed(() => lessons.value.find((i) => i.start <= hhmm.value && hhmm.value < i.end))
const next = computed(() => lessons.value.find((i) => i.start > hhmm.value))
const who = (i: any) => (d.value?.role === 'teacher' ? (i.classes ?? []).join(' + ') : i.teacher) || ''
</script>

<template>
  <NuxtLink v-if="d && d.semester" to="/jadwal" class="card block space-y-1 px-4 py-3">
    <div class="flex items-center justify-between">
      <div class="text-sm font-bold">Jadwal hari ini</div>
      <span class="text-xs muted">Lihat semua ›</span>
    </div>
    <p v-if="d.holiday" class="text-sm text-rose-600 dark:text-rose-400">Libur: {{ d.holiday }}</p>
    <p v-else-if="!lessons.length" class="text-sm muted">Tidak ada jam pelajaran hari ini.</p>
    <template v-else>
      <p v-if="current" class="truncate text-sm"><span class="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">Sekarang</span>
        <b class="ml-1">{{ current.subject_short }}</b> · {{ who(current) }} <span class="muted">({{ current.start }}–{{ current.end }})</span></p>
      <p v-if="next" class="truncate text-sm"><span class="rounded-full bg-sky-500/15 px-2 py-0.5 text-xs font-semibold text-sky-700 dark:text-sky-300">Berikutnya</span>
        <b class="ml-1">{{ next.subject_short }}</b> · {{ who(next) }} <span class="muted">({{ next.start }}–{{ next.end }})</span></p>
      <p v-if="!current && !next" class="text-sm muted">Jam pelajaran hari ini sudah selesai.</p>
    </template>
  </NuxtLink>
</template>