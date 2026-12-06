<script setup lang="ts">
import type { JadwalData } from '~/types/jadwal'

useHead({ title: 'Jadwal · GrisaKAD' })

const auth = useAuth()
const { data, error, loading, updatedAt, load } = useLoad(async () => (await auth.api<{ data: JadwalData }>('id', '/api/v1/me/schedule')).data)

const sel = ref<number | null>(null)
watch(data, (d) => {
  if (!d || sel.value) return
  sel.value = d.days.some((x) => x.iso === d.today_iso) ? d.today_iso : (d.days[0]?.iso ?? null)
}, { immediate: true })

const day = computed(() => data.value?.days.find((x) => x.iso === sel.value))
const isToday = computed(() => sel.value === data.value?.today_iso)

const now = ref(new Date())
let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => { timer = setInterval(() => { now.value = new Date() }, 30_000) })
onBeforeUnmount(() => timer && clearInterval(timer))
const hhmm = computed(() => `${String(now.value.getHours()).padStart(2, '0')}:${String(now.value.getMinutes()).padStart(2, '0')}`)
const live = (i: any) => isToday.value && i.start <= hhmm.value && hhmm.value < i.end
const sub = (i: any) => (data.value?.role === 'teacher' ? (i.classes ?? []).join(' + ') : i.teacher) || ''
const hours = computed(() => (day.value?.items ?? []).filter((i) => i.type === 'lesson' && i.subject).reduce((n, i) => n + ((i.jam_to ?? 0) - (i.jam_from ?? 0) + 1), 0))
</script>

<template>
  <div class="space-y-4">
    <div>
      <h1 class="text-xl font-bold">Jadwal {{ data?.role === 'teacher' ? 'mengajar' : 'pelajaran' }}</h1>
      <p v-if="data?.semester" class="text-xs muted">Semester {{ data.semester.name }} · {{ data.semester.year }}<template v-if="data.class"> · Kelas {{ data.class }}</template></p>
    </div>
    <LoadBar :loading="loading" :updated-at="updatedAt" @refresh="load()" />
    <Skeleton v-if="loading && !data" />
    <div v-else-if="error && !data" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ error }}</div>
    <div v-else-if="data && !data.semester" class="card p-5 text-sm muted">Semester belum diatur oleh sekolah.</div>

    <template v-else-if="data">
      <div v-if="data.holiday" class="card border-2 !border-rose-400 px-4 py-3 text-sm"><b>Hari ini libur:</b> {{ data.holiday }}</div>
      <div v-else-if="data.events.length" class="card px-4 py-3 text-sm"><b>Agenda hari ini:</b> {{ data.events.map((e) => e.title).join(', ') }}</div>

      <div class="flex gap-1 overflow-x-auto">
        <button v-for="x in data.days" :key="x.iso" class="btn shrink-0 !px-3 !py-1.5 text-sm" :class="sel === x.iso ? 'btn-primary' : 'btn-ghost'" @click="sel = x.iso">
          {{ x.label }}<span v-if="x.iso === data.today_iso" class="ml-1 text-[10px] opacity-70">•</span>
        </button>
      </div>

      <div v-if="day && !hours" class="card p-5 text-sm muted">Tidak ada jam pelajaran pada hari {{ day.label }}.</div>

      <div v-if="day && hours" class="space-y-2">
        <p class="text-xs muted">{{ hours }} jam pelajaran</p>
        <template v-for="(i, k) in day.items" :key="k">
          <div v-if="i.type === 'break'" class="px-2 text-center text-xs muted">{{ i.label }} · {{ i.start }}–{{ i.end }}</div>
          <div v-else class="card flex gap-3 px-4 py-3" :class="live(i) ? 'border-2 !border-emerald-500' : ''">
            <div class="w-14 shrink-0 text-center">
              <div class="text-lg font-bold leading-none">{{ i.jam_from }}<template v-if="i.jam_to !== i.jam_from">–{{ i.jam_to }}</template></div>
              <div class="mt-1 text-[10px] muted">jam ke</div>
            </div>
            <div class="min-w-0 flex-1">
              <template v-if="i.subject">
                <div class="break-words text-sm font-bold">{{ i.subject }}</div>
                <div class="text-sm">{{ sub(i) }}</div>
              </template>
              <div v-else class="text-sm muted">Kosong</div>
              <div class="text-xs muted">{{ i.start }}–{{ i.end }}<span v-if="live(i)" class="ml-2 font-semibold text-emerald-600 dark:text-emerald-400">berlangsung</span></div>
            </div>
          </div>
        </template>
      </div>
    </template>
  </div>
</template>
