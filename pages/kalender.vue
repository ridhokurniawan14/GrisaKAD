<script setup lang="ts">
useHead({ title: 'Kalender akademik · GrisaKAD' })

interface Ev { id: number; title: string; type: string; type_label: string; color: string; start: string; end: string; is_holiday: boolean; description: string | null }

const auth = useAuth()
const today = new Date()
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const todayIso = iso(today)
const bulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const bln = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const fmt = (d: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d); return m ? `${Number(m[3])} ${bln[Number(m[2]) - 1]} ${m[1]}` : d }
const range = (e: Ev) => e.start === e.end ? fmt(e.start) : `${fmt(e.start)} – ${fmt(e.end)}`

const cursor = ref(new Date(today.getFullYear(), today.getMonth(), 1))
const from = computed(() => iso(cursor.value))
const to = computed(() => iso(new Date(cursor.value.getFullYear(), cursor.value.getMonth() + 1, 0)))
const title = computed(() => `${bulan[cursor.value.getMonth()]} ${cursor.value.getFullYear()}`)
const move = (n: number) => { cursor.value = new Date(cursor.value.getFullYear(), cursor.value.getMonth() + n, 1); sel.value = null }
const toNow = () => { cursor.value = new Date(today.getFullYear(), today.getMonth(), 1); sel.value = todayIso }

const cal = useLoad(async () => (await auth.api<{ data: Ev[] }>('id', `/api/v1/me/calendar?from=${from.value}&to=${to.value}`)).data)
watch(cursor, () => cal.load())

const events = computed(() => cal.data.value ?? [])
const on = (d: string) => events.value.filter((e) => e.start <= d && d <= e.end)

const cells = computed(() => {
  const y = cursor.value.getFullYear(), m = cursor.value.getMonth()
  const lead = (new Date(y, m, 1).getDay() + 6) % 7 // Senin = kolom pertama
  const days = new Date(y, m + 1, 0).getDate()
  const out: ({ iso: string; d: number; col: number } | null)[] = Array(lead).fill(null)
  for (let d = 1; d <= days; d++) out.push({ iso: iso(new Date(y, m, d)), d, col: out.length % 7 })
  while (out.length % 7) out.push(null)
  return out
})

const sel = ref<string | null>(null)
const shown = computed(() => sel.value ? on(sel.value) : events.value)
const heading = computed(() => sel.value ? fmt(sel.value) : `Agenda ${title.value}`)
const isHoliday = (d: string) => on(d).some((e) => e.is_holiday)
const legend = [['Libur', '#ef4444'], ['Ujian', '#8b5cf6'], ['Kegiatan', '#0ea5e9'], ['Rapor', '#10b981']]
</script>

<template>
  <div>
    <h1 class="mb-1 text-xl font-bold">Kalender akademik</h1>
    <LoadBar :loading="cal.loading.value" :updated-at="cal.updatedAt.value" @refresh="cal.load()" />

    <section class="card p-3">
      <div class="mb-2 flex items-center justify-between">
        <button class="btn btn-ghost !px-3 !py-1.5" aria-label="Bulan sebelumnya" @click="move(-1)">‹</button>
        <button class="text-sm font-bold" @click="toNow">{{ title }}</button>
        <button class="btn btn-ghost !px-3 !py-1.5" aria-label="Bulan berikutnya" @click="move(1)">›</button>
      </div>

      <div class="grid grid-cols-7 text-center text-[11px] font-semibold muted">
        <span v-for="(h, i) in ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']" :key="h" :class="i > 4 ? 'text-rose-500' : ''">{{ h }}</span>
      </div>
      <div class="mt-1 grid grid-cols-7 gap-1">
        <template v-for="(c, i) in cells" :key="i">
          <div v-if="!c" />
          <button v-else class="relative flex aspect-square flex-col items-center justify-center rounded-xl text-sm transition"
            :class="[
              sel === c.iso ? 'ring-2 ring-amber-500' : '',
              c.iso === todayIso ? 'font-extrabold text-amber-700 dark:text-amber-300' : '',
              isHoliday(c.iso) ? 'bg-rose-500/10 text-rose-600 dark:text-rose-300' : c.col > 4 ? 'text-rose-500/80' : '',
            ]"
            @click="sel = sel === c.iso ? null : c.iso">
            {{ c.d }}
            <span class="absolute bottom-1 flex gap-0.5">
              <span v-for="e in on(c.iso).slice(0, 3)" :key="e.id" class="h-1.5 w-1.5 rounded-full" :style="{ background: e.color }" />
            </span>
          </button>
        </template>
      </div>

      <div class="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] muted">
        <span v-for="l in legend" :key="l[0]" class="flex items-center gap-1"><span class="h-2 w-2 rounded-full" :style="{ background: l[1] }" />{{ l[0] }}</span>
      </div>
    </section>

    <div class="mb-2 mt-5 flex items-center justify-between">
      <h2 class="font-bold">{{ heading }}</h2>
      <button v-if="sel" class="text-xs font-semibold text-amber-700 dark:text-amber-300" @click="sel = null">Lihat semua bulan ini</button>
    </div>
    <Skeleton v-if="cal.loading.value && !cal.data.value" />
    <div v-else-if="cal.error.value && !cal.data.value" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ cal.error.value }}</div>
    <div v-else-if="!shown.length" class="card p-5 text-center text-sm muted">Tidak ada agenda.</div>
    <section v-else class="card divide-y divide-slate-100 dark:divide-zinc-800">
      <div v-for="e in shown" :key="e.id" class="flex gap-3 p-3">
        <span class="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" :style="{ background: e.color }" />
        <div class="min-w-0 flex-1">
          <div class="font-semibold">{{ e.title }}</div>
          <div class="text-xs muted">{{ range(e) }} · {{ e.type_label }}<template v-if="e.is_holiday"> · tidak efektif</template></div>
          <p v-if="e.description" class="mt-1 text-xs">{{ e.description }}</p>
        </div>
      </div>
    </section>
  </div>
</template>
