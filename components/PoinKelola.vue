<script setup lang="ts">
import type { PoinDetail, PoinList, PoinMeta } from '~/types/poin'

const auth = useAuth()
const route = useRoute()
const perms = usePermissions()
const tab = ref<'all' | 'suggest'>('all')
const q = ref('')
const inactive = ref(false)
const page = ref(1)
const { data, error, loading, load } = useLoad(async () => await auth.api<PoinList>('id', `/api/v1/me/discipline/overview?filter=${tab.value}&q=${encodeURIComponent(q.value.trim())}&page=${page.value}&include_inactive=${inactive.value ? 1 : 0}&per_page=12`))

let t: ReturnType<typeof setTimeout> | undefined
watch(q, (v) => { clearTimeout(t); if (v.trim().length === 1) return; t = setTimeout(() => { page.value = 1; load(true) }, 400) })
watch([tab, inactive], () => { page.value = 1; load(true) })
const go = (p: number) => { page.value = p; load(true) }

const top = ref('')
const meta = ref<PoinMeta | null>(null)
const canManage = computed(() => perms.can('discipline.manage'))
onMounted(async () => {
  try { meta.value = (await auth.api<{ data: PoinMeta }>('id', '/api/v1/me/discipline/meta')).data } catch { /* abaikan */ }
  if (route.query.report) await openForm(String(route.query.report))
})

const inp = 'w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2.5 dark:border-zinc-700'
const bln = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const fmt = (ymd: string) => { const [y, m, d] = ymd.slice(0, 10).split('-').map(Number); return `${d} ${bln[m - 1]} ${y}` }
const msg = (e: any) => e?.status === 422 ? (Object.values(e?.data?.errors ?? {}).flat()[0] as string) || e?.data?.message || 'Isian belum lengkap.' : errorText(e)
const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)

// ---------- Catat poin ----------
const form = ref(false)
const f = reactive({ type_id: 0, occurred_on: today, note: '', report: '' })
const picked = ref<{ uuid: string; name: string; class: string | null }[]>([])
const sq = ref('')
const found = ref<{ uuid: string; name: string; class: string | null }[]>([])
const fbusy = ref(false)
const ferr = ref('')
const selType = computed(() => meta.value?.types.find((x) => x.id === f.type_id))

let st: ReturnType<typeof setTimeout> | undefined
watch(sq, (v) => {
  clearTimeout(st)
  if (v.trim().length < 3) { found.value = []; return }
  st = setTimeout(async () => { try { found.value = (await auth.api<{ data: any[] }>('id', `/api/v1/me/discipline/students?q=${encodeURIComponent(v.trim())}`)).data } catch { found.value = [] } }, 350)
})
const add = (s: any) => { if (!picked.value.some((p) => p.uuid === s.uuid)) picked.value.push(s); sq.value = ''; found.value = [] }

async function openForm(report = '', student?: { uuid: string; name: string; class: string | null }) {
  Object.assign(f, { type_id: 0, occurred_on: today, note: '', report })
  picked.value = student ? [student] : []
  sq.value = ''; found.value = []; ferr.value = ''
  if (report) {
    try { picked.value = (await auth.api<{ data: any[] }>('id', `/api/v1/me/discipline/report/${report}/students`)).data.filter((s) => s.role === 'terlapor') } catch { /* isi manual */ }
  }
  form.value = true
}
async function saveRecord() {
  ferr.value = ''
  if (!f.type_id) { ferr.value = 'Pilih jenis poin.'; return }
  if (!picked.value.length) { ferr.value = 'Pilih minimal satu siswa.'; return }
  fbusy.value = true
  try {
    await auth.api('id', '/api/v1/me/discipline/records', { method: 'POST', body: { type_id: f.type_id, students: picked.value.map((s) => s.uuid), occurred_on: f.occurred_on, note: f.note.trim() || null, report_uuid: f.report || null } })
    form.value = false
    const keep = cur.value?.student.uuid
    await load(true)
    if (keep) await openDetail(keep)
  } catch (e) { ferr.value = msg(e) } finally { fbusy.value = false }
}

// ---------- Detail siswa ----------
const cur = ref<PoinDetail | null>(null)
async function openDetail(uuid: string) {
  try { cur.value = (await auth.api<{ data: PoinDetail }>('id', `/api/v1/me/discipline/students/${uuid}`)).data } catch (e) { top.value = msg(e) }
}

// ---------- Batalkan catatan ----------
const voidTarget = ref<string | null>(null)
const voidReason = ref('')
const vbusy = ref(false)
const verr = ref('')
async function doVoid() {
  if (!voidTarget.value || !cur.value) return
  vbusy.value = true; verr.value = ''
  try {
    await auth.api('id', `/api/v1/me/discipline/records/${voidTarget.value}/void`, { method: 'POST', body: { reason: voidReason.value.trim() } })
    voidTarget.value = null; voidReason.value = ''
    await Promise.all([openDetail(cur.value.student.uuid), load(true)])
  } catch (e) { verr.value = msg(e) } finally { vbusy.value = false }
}

// ---------- Terbitkan SP ----------
const sp = ref(false)
const spLevel = ref(0)
const spNote = ref('')
const spBusy = ref(false)
const spErr = ref('')
function openSp() { spLevel.value = cur.value?.suggested_level_id ?? cur.value?.levels[0]?.id ?? 0; spNote.value = ''; spErr.value = ''; sp.value = true }
async function pdf(uuid: string) {
  const blob = await auth.api<Blob>('id', `/api/v1/me/discipline/letters/${uuid}/pdf`, { responseType: 'blob' })
  window.open(URL.createObjectURL(new Blob([blob], { type: 'application/pdf' })), '_blank')
}
async function issue() {
  if (!cur.value || !spLevel.value) return
  spBusy.value = true; spErr.value = ''
  try {
    const res = await auth.api<{ data: { uuid: string } }>('id', `/api/v1/me/discipline/students/${cur.value.student.uuid}/letters`, { method: 'POST', body: { level_id: spLevel.value, note: spNote.value.trim() || null } })
    sp.value = false
    await Promise.all([openDetail(cur.value.student.uuid), load(true)])
    await pdf(res.data.uuid)
  } catch (e) { spErr.value = msg(e) } finally { spBusy.value = false }
}
const pdfBusy = ref(false)
async function reprint(uuid: string) { pdfBusy.value = true; try { await pdf(uuid) } catch (e) { top.value = msg(e) } finally { pdfBusy.value = false } }
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between gap-3">
      <h1 class="text-xl font-bold">Poin siswa</h1>
      <button v-if="canManage" class="btn btn-primary" @click="openForm()">+ Catat poin</button>
    </div>

    <p v-if="top" class="card p-3 text-sm text-rose-600 dark:text-rose-400">{{ top }}</p>
    <div class="flex gap-2">
      <button class="shrink-0 rounded-full border px-3 py-1.5 text-sm" :class="tab === 'all' ? 'border-transparent bg-slate-900 text-white dark:bg-white dark:text-zinc-900' : 'border-slate-200 dark:border-zinc-700'" @click="tab = 'all'">Berpoin</button>
      <button class="shrink-0 rounded-full border px-3 py-1.5 text-sm" :class="tab === 'suggest' ? 'border-transparent bg-rose-600 text-white' : 'border-slate-200 dark:border-zinc-700'" @click="tab = 'suggest'">Perlu SP <span class="opacity-80">{{ data?.suggest_count ?? 0 }}</span></button>
    </div>
    <input v-if="tab === 'all'" v-model="q" placeholder="Cari nama siswa (min. 2 huruf)…" :class="inp">
    <label v-if="tab === 'all'" class="flex items-center gap-2 text-sm"><input v-model="inactive" type="checkbox"> Termasuk siswa nonaktif (keluar/DO/lulus)</label>

    <Skeleton v-if="loading && !data" />
    <div v-else-if="error && !data" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ error }}</div>
    <p v-else-if="!data?.data.length" class="card p-5 text-sm muted">{{ tab === 'suggest' ? 'Tidak ada siswa yang perlu diterbitkan surat.' : 'Belum ada siswa berpoin.' }}</p>
    <div v-else class="space-y-2">
      <button v-for="r in data.data" :key="r.uuid" class="card flex w-full items-center justify-between gap-3 p-4 text-left text-sm" @click="openDetail(r.uuid)">
        <div class="min-w-0">
          <div class="truncate font-semibold">{{ r.name }} <span v-if="r.inactive" class="ml-1 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-zinc-700 dark:text-zinc-200">{{ r.status_label ?? 'Nonaktif' }}</span></div>
          <div class="text-xs muted">{{ r.class ?? '-' }}<template v-if="r.level"> · tingkat {{ r.level }}</template></div>
          <span v-if="r.needs_letter" class="mt-1 inline-block rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">Perlu {{ r.level }}</span>
        </div>
        <div class="text-2xl font-extrabold" :class="r.total > 0 ? 'text-rose-600 dark:text-rose-400' : 'muted'">{{ r.total }}</div>
      </button>
      <div v-if="data.meta.pages > 1" class="flex items-center justify-between pt-1 text-sm">
        <button class="btn btn-ghost" :disabled="data.meta.page <= 1" @click="go(data.meta.page - 1)">‹ Sebelumnya</button>
        <span class="muted">{{ data.meta.page }} / {{ data.meta.pages }}</span>
        <button class="btn btn-ghost" :disabled="data.meta.page >= data.meta.pages" @click="go(data.meta.page + 1)">Berikutnya ›</button>
      </div>
    </div>

    <!-- Detail siswa -->
    <div v-if="cur" class="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" @click.self="cur = null">
      <div class="max-h-[92vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-t-2xl bg-white p-5 dark:bg-zinc-900 sm:rounded-2xl">
        <div class="flex items-start justify-between gap-3">
          <div><h2 class="text-lg font-bold">{{ cur.student.name }}</h2><p class="text-sm muted">{{ cur.student.class ?? '-' }}<template v-if="cur.student.nisn"> · NISN {{ cur.student.nisn }}</template></p></div>
          <button class="text-2xl leading-none muted" @click="cur = null">×</button>
        </div>

        <div class="rounded-xl bg-slate-50 p-4 text-center dark:bg-zinc-800">
          <div class="text-xs uppercase muted">Total poin</div>
          <div class="text-4xl font-extrabold" :class="cur.total > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'">{{ cur.total }}</div>
          <div v-if="cur.level" class="text-sm font-semibold">Tingkat tercapai: {{ cur.level }}</div>
        </div>

        <div v-if="cur.needs_letter && cur.can_manage" class="flex items-center justify-between gap-3 rounded-xl bg-rose-50 p-3 text-sm dark:bg-rose-500/10">
          <span>Sudah mencapai batas <b>{{ cur.level }}</b>, surat belum diterbitkan.</span>
          <button class="btn btn-primary shrink-0" @click="openSp">Terbitkan</button>
        </div>
        <div v-if="cur.can_manage" class="flex gap-2">
          <button v-if="!cur.inactive" class="btn btn-ghost flex-1" @click="openForm('', cur.student)">+ Catat poin</button>
          <button class="btn btn-ghost flex-1" @click="openSp">Terbitkan surat</button>
        </div>

        <section class="space-y-2">
          <h3 class="text-xs font-semibold uppercase muted">Riwayat</h3>
          <p v-if="!cur.records.length" class="text-sm muted">Belum ada catatan.</p>
          <div v-for="r in cur.records" :key="r.uuid" class="rounded-xl border border-slate-200 p-3 text-sm dark:border-zinc-700" :class="r.voided_at ? 'opacity-50' : ''">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0"><div class="font-semibold" :class="r.voided_at ? 'line-through' : ''">{{ r.type_name }}</div><div class="text-xs muted">{{ fmt(r.occurred_on) }}<template v-if="r.by"> · {{ r.by }}</template><template v-if="r.note"> · {{ r.note }}</template></div></div>
              <b class="shrink-0" :class="r.kind === 'prestasi' ? 'text-emerald-600' : 'text-rose-600'">{{ r.kind === 'prestasi' ? '−' : '+' }}{{ r.points }}</b>
            </div>
            <div v-if="r.voided_at" class="mt-1 text-xs">Dibatalkan: {{ r.void_reason }}</div>
            <button v-else-if="cur.can_manage" class="mt-1 text-xs font-semibold text-rose-600" @click="voidTarget = r.uuid!; voidReason = ''; verr = ''">Batalkan catatan</button>
          </div>
        </section>

        <section v-if="cur.letters.length" class="space-y-2">
          <h3 class="text-xs font-semibold uppercase muted">Surat diterbitkan</h3>
          <div v-for="l in cur.letters" :key="l.uuid" class="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-sm dark:border-zinc-700">
            <div><b>{{ l.level_name }}</b> <span class="muted">· {{ fmt(l.issued_on) }} · {{ l.points_at_issue }} poin</span><div class="text-xs muted">{{ l.number }}</div></div>
            <button class="btn btn-ghost !px-3 !py-1.5 text-xs" :disabled="pdfBusy" @click="reprint(l.uuid)">Cetak</button>
          </div>
        </section>
      </div>
    </div>

    <!-- Form catat poin -->
    <div v-if="form" class="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 sm:items-center" @click.self="form = false">
      <div class="max-h-[92vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-t-2xl bg-white p-5 dark:bg-zinc-900 sm:rounded-2xl">
        <div class="flex items-center justify-between"><h2 class="text-lg font-bold">Catat poin</h2><button class="text-2xl leading-none muted" @click="form = false">×</button></div>

        <label class="block text-sm font-medium">Jenis
          <select v-model.number="f.type_id" :class="inp + ' mt-1'">
            <option :value="0" disabled>Pilih jenis…</option>
            <optgroup label="Pelanggaran"><option v-for="x in meta?.types.filter((y) => y.kind === 'pelanggaran')" :key="x.id" :value="x.id">{{ x.name }} (+{{ x.points }})</option></optgroup>
            <optgroup label="Prestasi"><option v-for="x in meta?.types.filter((y) => y.kind === 'prestasi')" :key="x.id" :value="x.id">{{ x.name }} (−{{ x.points }})</option></optgroup>
          </select>
        </label>
        <p v-if="selType" class="text-xs muted">{{ selType.kind === 'prestasi' ? 'Mengurangi' : 'Menambah' }} {{ selType.points }} poin untuk tiap siswa terpilih.</p>

        <div class="space-y-2">
          <div class="text-sm font-medium">Siswa</div>
          <input v-model="sq" placeholder="Cari nama siswa (min. 3 huruf)…" :class="inp">
          <div v-if="found.length" class="divide-y rounded-xl border border-slate-200 dark:divide-zinc-700 dark:border-zinc-700">
            <button v-for="s in found" :key="s.uuid" class="flex w-full items-center justify-between px-3 py-2 text-left text-sm" @click="add(s)">{{ s.name }} <span class="muted">{{ s.class ?? '-' }}</span></button>
          </div>
          <div v-for="(s, i) in picked" :key="s.uuid" class="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm dark:bg-zinc-800"><span>{{ s.name }} <span class="muted">· {{ s.class ?? '-' }}</span></span><button class="text-rose-600" @click="picked.splice(i, 1)">Hapus</button></div>
        </div>

        <label class="block text-sm font-medium">Tanggal kejadian<input v-model="f.occurred_on" type="date" :max="today" :class="inp + ' mt-1'"></label>
        <label class="block text-sm font-medium">Catatan (opsional)<textarea v-model="f.note" rows="2" maxlength="500" :class="inp + ' mt-1'" /></label>
        <p v-if="f.report" class="text-xs muted">Terhubung dengan laporan BK.</p>

        <p v-if="ferr" class="text-sm text-rose-600 dark:text-rose-400">{{ ferr }}</p>
        <button class="btn btn-primary w-full" :disabled="fbusy" @click="saveRecord">{{ fbusy ? 'Menyimpan…' : 'Simpan' }}</button>
      </div>
    </div>

    <!-- Batalkan catatan -->
    <div v-if="voidTarget" class="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 p-4 sm:items-center" @click.self="voidTarget = null">
      <div class="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl dark:bg-zinc-900">
        <h3 class="text-base font-bold">Batalkan catatan poin?</h3>
        <p class="mt-1 text-sm muted">Poin dikurangi lagi, tapi catatan tetap tampil sebagai dibatalkan.</p>
        <textarea v-model="voidReason" rows="2" maxlength="300" placeholder="Alasan pembatalan" :class="inp + ' mt-3'" />
        <p v-if="verr" class="mt-1 text-xs text-rose-600">{{ verr }}</p>
        <div class="mt-4 grid grid-cols-2 gap-2"><button class="btn btn-ghost" :disabled="vbusy" @click="voidTarget = null">Batal</button><button class="btn bg-rose-500 text-white hover:bg-rose-400" :disabled="vbusy || voidReason.trim().length < 3" @click="doVoid">{{ vbusy ? 'Memproses…' : 'Ya, batalkan' }}</button></div>
      </div>
    </div>

    <!-- Terbitkan SP -->
    <div v-if="sp && cur" class="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 p-4 sm:items-center" @click.self="sp = false">
      <div class="w-full max-w-sm space-y-3 rounded-2xl bg-white p-5 shadow-xl dark:bg-zinc-900">
        <h3 class="text-base font-bold">Terbitkan surat</h3>
        <p class="text-sm muted">{{ cur.student.name }} · {{ cur.total }} poin</p>
        <select v-model.number="spLevel" :class="inp"><option v-for="l in cur.levels" :key="l.id" :value="l.id">{{ l.name }} (batas {{ l.min_points }})</option></select>
        <textarea v-model="spNote" rows="2" maxlength="500" placeholder="Keterangan tambahan (opsional)" :class="inp" />
        <p v-if="spErr" class="text-xs text-rose-600">{{ spErr }}</p>
        <div class="grid grid-cols-2 gap-2"><button class="btn btn-ghost" :disabled="spBusy" @click="sp = false">Batal</button><button class="btn btn-primary" :disabled="spBusy || !spLevel" @click="issue">{{ spBusy ? 'Membuat…' : 'Terbitkan & cetak' }}</button></div>
      </div>
    </div>
  </div>
</template>