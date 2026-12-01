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
const items = computed(() => (list.data.value ?? []).slice(0, 3))
</script>

<template>
  <section v-if="items.length" class="card">
    <NuxtLink to="/kalender" class="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 dark:border-zinc-800">
      <span class="flex items-center gap-2 text-sm font-bold"><Icon name="clock" /> Agenda sekolah</span>
      <span class="text-xs font-semibold text-amber-700 dark:text-amber-300">Kalender</span>
    </NuxtLink>
    <ul class="divide-y divide-slate-100 dark:divide-zinc-800">
      <li v-for="e in items" :key="e.id" class="flex items-center gap-3 px-4 py-2.5">
        <span class="h-2.5 w-2.5 shrink-0 rounded-full" :style="{ background: e.color }" />
        <div class="min-w-0 flex-1">
          <div class="truncate text-sm font-semibold">{{ e.title }}</div>
          <div class="text-xs muted">{{ when(e) }}<template v-if="e.is_holiday"> · libur</template></div>
        </div>
      </li>
    </ul>
  </section>
</template>
