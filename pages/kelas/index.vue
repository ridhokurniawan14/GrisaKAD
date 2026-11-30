<script setup lang="ts">
import type { Roster, RosterStudent } from '~/types'

useHead({ title: 'Kelas saya · GrisaKAD' })

const auth = useAuth()
const wa = useWhatsApp()
const { data, error, loading, updatedAt, load } = useLoad(async () => (await auth.api<{ data: Roster[] }>('id', '/api/v1/me/roster')).data)

const picked = ref(0)
const q = ref('')
const sex = ref<'' | 'L' | 'P'>('')
const detail = ref<RosterStudent | null>(null)
const cls = computed(() => data.value?.[picked.value] ?? null)

// Saat modal terbuka, halaman di belakang dikunci agar yang bergulir hanya isi modal.
watch(() => !!detail.value, (open) => { if (import.meta.client) document.body.style.overflow = open ? 'hidden' : '' })
onBeforeUnmount(() => { if (import.meta.client) document.body.style.overflow = '' })

const sexOf = (g: string | null): 'L' | 'P' | '' => (g === 'L' || g === 'male' ? 'L' : g === 'P' || g === 'female' ? 'P' : '')

const stats = computed(() => {
  const list = cls.value?.students ?? []
  const L = list.filter((s) => sexOf(s.gender) === 'L').length
  const P = list.filter((s) => sexOf(s.gender) === 'P').length
  const withParent = list.filter((s) => s.guardians.some((g) => g.phone)).length
  const pct = (n: number) => (list.length ? Math.round((n / list.length) * 100) : 0)
  return { total: list.length, L, P, pL: pct(L), pP: pct(P), withParent, pParent: pct(withParent), noContact: list.filter((s) => !s.contact).length }
})

const rows = computed(() => {
  const term = q.value.trim().toLowerCase()
  return (cls.value?.students ?? []).filter((s) =>
    (!sex.value || sexOf(s.gender) === sex.value)
    && (!term || s.name.toLowerCase().includes(term) || (s.nisn ?? '').includes(term) || (s.nis ?? '').includes(term)))
})
const pager = usePager(rows, 15)
watch([q, picked, sex], () => pager.reset())

const bulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const fmtDate = (d: string | null) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d ?? '')
  return m ? `${Number(m[3])} ${bulan[Number(m[2]) - 1]} ${m[1]}` : '-'
}
const age = (d: string | null) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d ?? '')
  if (!m) return null
  const now = new Date()
  let a = now.getFullYear() - Number(m[1])
  if (now.getMonth() + 1 < Number(m[2]) || (now.getMonth() + 1 === Number(m[2]) && now.getDate() < Number(m[3]))) a--
  return a
}
const RELS = ['ayah', 'ibu', 'wali'] as const
const form = reactive<Record<string, { phone: string; name: string; saving: boolean; msg: string; ok: boolean }>>({})
watch(detail, (d) => {
  RELS.forEach((r) => {
    const g = d?.guardians.find((x) => x.relation === r)
    form[r] = { phone: g?.phone ? '0' + g.phone.replace(/^62/, '') : '', name: g?.name ?? '', saving: false, msg: '', ok: false }
  })
})
const guardianOf = (r: string) => detail.value?.guardians.find((x) => x.relation === r) ?? null
async function saveGuardian(r: string) {
  const d = detail.value
  if (!d) return
  const f = form[r]
  f.saving = true; f.msg = ''
  try {
    await auth.api('id', `/api/v1/me/roster/${encodeURIComponent(d.id)}/guardian`, { method: 'PUT', body: { relation: r, phone: f.phone, name: f.name } })
    await load()
    wa.reload()
    detail.value = data.value?.[picked.value]?.students.find((x) => x.id === d.id) ?? null
    nextTick(() => { form[r].ok = true; form[r].msg = 'Tersimpan ✓' })
  } catch (e: any) {
    f.ok = false
    f.msg = e?.data?.message ?? e?.response?._data?.message ?? 'Gagal menyimpan. Coba lagi.'
  } finally {
    f.saving = false
  }
}
const relLabel = (r: string) => ({ ayah: 'Ayah', ibu: 'Ibu', wali: 'Wali' } as Record<string, string>)[r] ?? r

const school = computed(() => useBrand().brand.value?.name || 'sekolah')
const waHref = (phone: string, who: string, student: RosterStudent) =>
  `https://wa.me/${phone}?text=${encodeURIComponent(`Assalamu'alaikum, ${who} (kelas ${cls.value?.class.name}). Kami dari wali kelas ${school.value}.`)}`
const quick = (s: RosterStudent) => {
  const c = s.contact
  return c ? waHref(c.phone, c.source === 'siswa' ? s.name : `Bapak/Ibu wali dari ${s.name}`, s) : null
}
const labelOf = (s: RosterStudent) => (!s.contact ? '' : s.contact.source === 'siswa' ? 'siswa' : s.contact.source)
</script>

<template>
  <div>
    <h1 class="mb-1 text-xl font-bold">Kelas saya</h1>
    <LoadBar :loading="loading" :updated-at="updatedAt" @refresh="load()" />

    <Skeleton v-if="loading && !data" />
    <div v-else-if="error && !data" class="card p-5 text-sm">
      <p class="text-rose-600 dark:text-rose-400">{{ error }}</p>
      <p class="mt-1 muted">Akun ini mungkin belum ditetapkan sebagai wali kelas pada tahun ajaran aktif. Hubungi admin.</p>
    </div>
    <div v-else-if="data && !data.length" class="card p-5 text-sm muted">Belum ada kelas yang Anda walikan pada tahun ajaran aktif.</div>

    <template v-else-if="cls">
      <div v-if="data!.length > 1" class="mb-3 flex gap-2 overflow-x-auto">
        <button v-for="(c, i) in data" :key="c.class.id" class="btn btn-ghost whitespace-nowrap" :class="{ '!border-amber-500 !text-amber-700 dark:!text-amber-300': i === picked }" @click="picked = i">{{ c.class.name }}</button>
      </div>

      <section class="card p-5">
        <div class="flex items-baseline justify-between gap-2">
          <h2 class="text-lg font-bold">{{ cls.class.name }}</h2>
          <span class="text-xs muted">{{ stats.total }} siswa</span>
        </div>
        <div class="mt-3 grid grid-cols-3 gap-3 text-center">
          <div><div class="text-xl font-extrabold">{{ stats.total }}</div><div class="text-xs muted">Total</div></div>
          <div><div class="text-xl font-extrabold text-sky-600 dark:text-sky-400">{{ stats.L }}</div><div class="text-xs muted">Laki-laki · {{ stats.pL }}%</div></div>
          <div><div class="text-xl font-extrabold text-pink-600 dark:text-pink-400">{{ stats.P }}</div><div class="text-xs muted">Perempuan · {{ stats.pP }}%</div></div>
        </div>
        <div class="mt-3 flex h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
          <div class="bg-sky-500" :style="{ width: stats.pL + '%' }" /><div class="bg-pink-500" :style="{ width: stats.pP + '%' }" />
        </div>
        <div class="mt-4 flex flex-wrap justify-between gap-1 border-t border-slate-100 pt-3 text-xs dark:border-zinc-800">
          <span class="muted">Nomor orang tua tersedia: <b class="text-slate-800 dark:text-zinc-100">{{ stats.withParent }}/{{ stats.total }}</b> ({{ stats.pParent }}%)</span>
          <span v-if="stats.noContact" class="text-rose-600 dark:text-rose-400">{{ stats.noContact }} siswa tanpa nomor sama sekali</span>
        </div>
      </section>

      <div class="relative mt-4">
        <Icon name="search" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input v-model="q" type="search" placeholder="Cari nama, NISN, atau NIS" class="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none focus:border-amber-500 dark:border-zinc-700 dark:bg-zinc-900">
      </div>
      <div class="mt-3 flex gap-2">
        <button v-for="o in [{ k: '', l: 'Semua' }, { k: 'L', l: 'Laki-laki' }, { k: 'P', l: 'Perempuan' }]" :key="o.k" class="rounded-full border px-3 py-1 text-xs font-semibold"
          :class="sex === o.k ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300' : 'border-slate-200 text-slate-600 dark:border-zinc-700 dark:text-zinc-300'" @click="sex = o.k as any">{{ o.l }}</button>
      </div>

      <Pager v-model:page="pager.page.value" :pages="pager.pages.value" :total="pager.total.value" :size="pager.size" />

      <section class="card mt-3 divide-y divide-slate-100 dark:divide-zinc-800">
        <div v-for="(s, i) in pager.slice.value" :key="s.id" class="flex items-center gap-2 p-2 pr-3">
          <button type="button" class="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2 text-left transition hover:bg-slate-50 dark:hover:bg-zinc-800/60" @click="detail = s">
            <span class="w-6 shrink-0 text-center text-xs muted">{{ (pager.page.value - 1) * pager.size + i + 1 }}</span>
            <span class="min-w-0">
              <span class="block truncate font-semibold">{{ s.name }}</span>
              <span class="block text-xs muted">NISN {{ s.nisn ?? '-' }}<template v-if="sexOf(s.gender)"> · {{ sexOf(s.gender) }}</template></span>
            </span>
          </button>
          <a v-if="quick(s)" :href="quick(s)!" target="_blank" rel="noopener" class="flex shrink-0 flex-col items-center rounded-xl bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
            <Icon name="chat" /> {{ labelOf(s) }}
          </a>
          <span v-else class="shrink-0 px-1 text-[11px] muted">Tanpa nomor</span>
        </div>
        <div v-if="!rows.length" class="p-5 text-center text-sm muted">Tidak ada siswa yang cocok.</div>
      </section>
      <Pager v-model:page="pager.page.value" :pages="pager.pages.value" :total="pager.total.value" :size="pager.size" />
      <div class="h-6" />
    </template>

    <!-- Detail siswa -->
    <Teleport to="body">
    <div v-if="detail" class="fixed inset-0 z-[70] flex items-end justify-center overflow-hidden bg-black/50 sm:items-center" @click.self="detail = null">
      <div class="max-h-[88dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-5 pb-8 dark:bg-zinc-900 sm:rounded-3xl" style="-webkit-overflow-scrolling: touch">
        <div class="flex items-start justify-between gap-3">
          <div class="flex min-w-0 items-center gap-3">
            <Avatar :name="detail.name" size="sm" />
            <div class="min-w-0">
              <h3 class="truncate text-lg font-bold">{{ detail.name }}</h3>
              <p class="text-xs muted">{{ cls?.class.name }}<template v-if="detail.entry_year"> · Angkatan {{ detail.entry_year }}</template></p>
            </div>
          </div>
          <button class="btn btn-ghost !px-3 !py-1.5" @click="detail = null">Tutup</button>
        </div>

        <dl class="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <div><dt class="text-xs muted">NISN</dt><dd class="font-medium">{{ detail.nisn ?? '-' }}</dd></div>
          <div><dt class="text-xs muted">NIS</dt><dd class="font-medium">{{ detail.nis ?? '-' }}</dd></div>
          <div><dt class="text-xs muted">Jenis kelamin</dt><dd class="font-medium">{{ sexOf(detail.gender) === 'L' ? 'Laki-laki' : sexOf(detail.gender) === 'P' ? 'Perempuan' : '-' }}</dd></div>
          <div><dt class="text-xs muted">Usia</dt><dd class="font-medium">{{ age(detail.birth_date) !== null ? age(detail.birth_date) + ' tahun' : '-' }}</dd></div>
          <div class="col-span-2"><dt class="text-xs muted">Tempat, tanggal lahir</dt><dd class="font-medium">{{ detail.birth_place ?? '-' }}, {{ fmtDate(detail.birth_date) }}</dd></div>
          <div class="col-span-2"><dt class="text-xs muted">Alamat</dt><dd class="font-medium">{{ detail.address || '-' }}</dd></div>
          <div class="col-span-2">
            <dt class="text-xs muted">No. HP siswa</dt>
            <dd class="flex items-center justify-between gap-2 font-medium">{{ detail.phone ? '+' + detail.phone : '-' }}
              <a v-if="detail.phone" :href="waHref(detail.phone, detail.name, detail)" target="_blank" rel="noopener" class="rounded-lg bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">WhatsApp</a>
            </dd>
          </div>
        </dl>

        <h4 class="mt-5 text-sm font-bold">Nomor WhatsApp orang tua / wali</h4>
        <p class="mt-0.5 text-xs muted">Silakan lengkapi atau perbarui nomor agar bisa dihubungi langsung. Perubahan tercatat atas nama Anda.</p>
        <ul class="mt-2 space-y-3">
          <li v-for="r in RELS" :key="r" class="rounded-xl border border-slate-200 p-3 dark:border-zinc-800">
            <div class="flex items-center justify-between gap-2 text-sm">
              <span class="font-semibold">{{ relLabel(r) }}<template v-if="guardianOf(r)?.name">: {{ guardianOf(r)!.name }}</template></span>
              <span v-if="guardianOf(r)?.occupation" class="truncate text-xs muted">{{ guardianOf(r)!.occupation }}</span>
            </div>
            <input v-if="!guardianOf(r)" v-model="form[r].name" type="text" maxlength="150" :placeholder="`Nama ${relLabel(r).toLowerCase()} (wajib untuk data baru)`" class="mt-2 w-full rounded-lg border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-zinc-700">
            <div class="mt-2 flex gap-2">
              <input v-model="form[r].phone" type="tel" inputmode="tel" maxlength="20" placeholder="08xxxxxxxxxx" class="min-w-0 flex-1 rounded-lg border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-zinc-700" @input="form[r].msg = ''">
              <button type="button" class="btn btn-primary !px-3 !py-2 text-xs" :disabled="form[r].saving" @click="saveGuardian(r)">{{ form[r].saving ? '…' : 'Simpan' }}</button>
              <a v-if="guardianOf(r)?.phone" :href="waHref(guardianOf(r)!.phone!, `Bapak/Ibu ${guardianOf(r)!.name ?? 'wali'} (${relLabel(r).toLowerCase()} dari ${detail.name})`, detail)" target="_blank" rel="noopener" class="flex items-center rounded-lg bg-emerald-500/10 px-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">WA</a>
            </div>
            <p v-if="form[r].msg" class="mt-1 text-xs" :class="form[r].ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'">{{ form[r].msg }}</p>
          </li>
        </ul>

        <NuxtLink :to="`/siswa/${detail.id}`" class="btn btn-primary mt-5 w-full text-center">Lihat tagihan siswa</NuxtLink>
      </div>
    </div>
    </Teleport>
  </div>
</template>
