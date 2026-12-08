<script setup lang="ts">
interface Ev { id: number; title: string; color: string; start: string; end: string; type_label: string; is_holiday: boolean }

const auth = useAuth()
const list = useLoad(async () => (await auth.api<{ data: Ev[] }>('id', '/api/v1/me/calendar?upcoming=1')).data)

const bln = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const part = (d: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d); return m ? { d: Number(m[3]), b: bln[Number(m[2]) - 1] } : { d: 0, b: '' } }
const today = (() => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}` })()
const when = (e: Ev) => {
  const s = part(e.start), f = part(e.end)
  const base = e.start === e.end ? `${s.d} ${s.b}` : `${s.d} ${s.b} – ${f.d} ${f.b}`
  return e.start <= today && today <= e.end ? `Hari ini · ${base}` : base
}
const first = computed(() => (list.data.value ?? [])[0] ?? null)
const more = computed(() => Math.max(0, (list.data.value ?? []).length - 1))
</script>

<template>
  <!-- Satu agenda terdekat saja; selengkapnya di Menu → Kalender. -->
  <NuxtLink v-if="first" to="/kalender" class="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-zinc-800 dark:bg-zinc-900">
    <span class="h-2.5 w-2.5 shrink-0 rounded-full" :style="{ background: first.color }" />
    <div class="min-w-0 flex-1 leading-tight">
      <div class="truncate text-sm font-semibold">{{ first.title }}</div>
      <div class="text-xs muted">{{ when(first) }}<template v-if="first.is_holiday"> · libur</template></div>
    </div>
    <span class="shrink-0 text-xs font-semibold text-amber-700 dark:text-amber-300">Agenda<template v-if="more"> +{{ more }}</template> ›</span>
  </NuxtLink>
</template>