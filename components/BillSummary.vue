<script setup lang="ts">
import type { StudentBills } from '~/types'

const props = defineProps<{ data: StudentBills }>()

const net = computed(() => props.data.total.bill - props.data.total.discount)
const pct = computed(() => (net.value > 0 ? Math.min(100, Math.round((props.data.total.paid / net.value) * 100)) : 0))
</script>

<template>
  <div class="space-y-4">
    <section class="card p-5">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <h2 class="truncate text-lg font-bold">{{ data.student.name }}</h2>
          <p class="text-sm muted">
            {{ data.student.class ?? 'Belum ada kelas' }}<template v-if="data.student.nisn"> · NISN {{ data.student.nisn }}</template>
          </p>
          <p v-if="data.academic_year" class="text-xs muted">Tahun ajaran {{ data.academic_year.code }}</p>
        </div>
        <StatusBadge :status="data.status" />
      </div>

      <template v-if="data.status !== 'tidak_ada_tagihan'">
        <div class="mt-5">
          <div class="text-xs uppercase tracking-wide muted">Sisa tagihan</div>
          <div class="text-3xl font-extrabold tracking-tight" :class="data.total.remaining > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'">
            {{ rp(data.total.remaining) }}
          </div>
        </div>

        <div class="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800" role="progressbar" :aria-valuenow="pct" aria-valuemin="0" aria-valuemax="100">
          <div class="h-full rounded-full bg-emerald-500 transition-all" :style="{ width: pct + '%' }" />
        </div>
        <div class="mt-2 flex justify-between text-xs muted">
          <span>Terbayar {{ rp(data.total.paid) }}</span>
          <span>{{ pct }}% dari {{ rp(net) }}</span>
        </div>
        <p v-if="data.total.discount > 0" class="mt-1 text-xs muted">Sudah termasuk diskon {{ rp(data.total.discount) }}.</p>
      </template>
      <p v-else class="mt-4 text-sm muted">Belum ada tagihan untuk tahun ajaran ini.</p>
    </section>

    <section v-if="data.categories.length" class="card divide-y divide-slate-100 dark:divide-zinc-800">
      <div v-for="c in data.categories" :key="c.code + c.label" class="flex items-center justify-between gap-3 p-4">
        <div class="min-w-0">
          <div class="font-semibold">{{ c.label }}</div>
          <div class="text-xs muted">
            Tagihan {{ rp(c.bill - c.discount) }} · Terbayar {{ rp(c.paid) }}
          </div>
        </div>
        <div class="shrink-0 text-right">
          <div class="text-sm font-bold">{{ c.remaining > 0 ? rp(c.remaining) : 'Lunas' }}</div>
          <StatusBadge :status="c.status" class="mt-1" />
        </div>
      </div>
    </section>
  </div>
</template>
