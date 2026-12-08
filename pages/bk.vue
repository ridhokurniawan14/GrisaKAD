<script setup lang="ts">
import type { LpDetail, LpInbox } from '~/types/laporan'
import { LP_STATUS } from '~/types/laporan'

useHead({ title: 'Laporan BK · GrisaKAD' })

const auth = useAuth()
const perms = usePermissions()
const status = ref('all')
const q = ref('')
const page = ref(1)
const { data, error, loading, load } = useLoad(async () => await auth.api<LpInbox>('id', `/api/v1/me/reports/inbox?status=${status.value}&q=${encodeURIComponent(q.value.trim())}&page=${page.value}&per_page=10`))

let t: ReturnType<typeof setTimeout> | undefined
watch(q, () => { clearTimeout(t); t = setTimeout(() => { page.value = 1; load(true) }, 400) })
watch(status, () => { page.value = 1; load(true) })
function go(p: number) { page.value = p; load(true) }

const tabs = [['all', 'Semua'], ['baru', 'Baru'], ['diterima', 'Diterima'], ['diproses', 'Diproses'], ['selesai', 'Selesai'], ['ditolak', 'Ditolak']]

const cur = ref<LpDetail | null>(null)
const imgs = ref<Record<number, string>>({})
const f = reactive({ status: 'diterima', severity: '', reply: '', homeroom: '', notifyHome: false, note: '' })
const busy = ref(false)
const err = ref('')
const ok = ref('')

async function openDetail(uuid: string) {
  err.value = ''; ok.value = ''
  Object.values(imgs.value).forEach((u) => URL.revokeObjectURL(u)); imgs.value = {}
  try {
    cur.value = (await auth.api<{ data: LpDetail }>('id', `/api/v1/me/reports/${uuid}`)).data
  } catch (e) { err.value = errorText(e); return }
  const d = cur.value
  Object.assign(f, { status: d.status === 'baru' ? 'diterima' : d.status, severity: d.severity ?? '', reply: d.reply_to_reporter ?? '', homeroom: d.homeroom_note ?? '', notifyHome: d.notify_homeroom, note: '' })
  for (const file of d.files) {
    try { imgs.value[file.id] = URL.createObjectURL(await auth.api<Blob>('id', `/api/v1/me/reports/${uuid}/files/${file.id}`, { responseType: 'blob' })) } catch { /* lewati */ }
  }
}
function close() { Object.values(imgs.value).forEach((u) => URL.revokeObjectURL(u)); imgs.value = {}; cur.value = null }
onBeforeUnmount(close)

async function save() {
  if (!cur.value) return
  if (f.status === 'ditolak' && !f.note.trim() && !f.reply.trim()) { err.value = 'Isi alasan penolakan pada kolom catatan.'; return }
  if (f.notifyHome && !f.homeroom.trim()) { err.value = 'Isi pesan untuk wali kelas.'; return }
  busy.value = true; err.value = ''; ok.value = ''
  try {
    await auth.api('id', `/api/v1/me/reports/${cur.value.uuid}/status`, { method: 'POST', body: {
      status: f.status, severity: f.severity || null, reply_to_reporter: f.reply.trim() || null,
      homeroom_note: f.homeroom.trim() || null, notify_homeroom: f.notifyHome, note: f.note.trim() || null,
    } })
    const id = cur.value.uuid
    await Promise.all([openDetail(id), load(true)])
    ok.value = 'Tersimpan.'
  } catch (e) { err.value = msg(e) } finally { busy.value = false }
}

async function addNote() {
  if (!cur.value || !f.note.trim()) return
  busy.value = true; err.value = ''
  try {
    await auth.api('id', `/api/v1/me/reports/${cur.value.uuid}/notes`, { method: 'POST', body: { note: f.note.trim() } })
    await openDetail(cur.value.uuid)
  } catch (e) { err.value = msg(e) } finally { busy.value = false }
}

const bln = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const fmt = (ymd: string) => { const [y, m, d] = ymd.slice(0, 10).split('-').map(Number); return `${d} ${bln[m - 1]} ${y}` }
const askDel = ref<'one' | 'all' | null>(null)
async function doDelete() {
  const mode = askDel.value
  busy.value = true; err.value = ''
  try {
    if (mode === 'one' && cur.value) {
      await auth.api('id', `/api/v1/me/reports/${cur.value.uuid}`, { method: 'DELETE' })
      close()
    } else if (mode === 'all') {
      await auth.api('id', '/api/v1/me/reports/purge-rejected', { method: 'POST' })
      page.value = 1
    }
    askDel.value = null
    await load(true)
  } catch (e) { err.value = msg(e); askDel.value = null } finally { busy.value = false }
}

const msg = (e: any) => e?.status === 422 ? (Object.values(e?.data?.errors ?? {}).flat()[0] as string) || e?.data?.message || 'Isian belum lengkap.' : errorText(e)
const inp = 'w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2.5 dark:border-zinc-700'
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-xl font-bold">Laporan BK</h1>

    <div class="flex gap-2 overflow-x-auto pb-1">
      <button v-for="[k, l] in tabs" :key="k" class="shrink-0 rounded-full border px-3 py-1.5 text-sm" :class="status === k ? 'border-transparent bg-slate-900 text-white dark:bg-white dark:text-zinc-900' : 'border-slate-200 dark:border-zinc-700'" @click="status = k">
        {{ l }} <span class="opacity-70">{{ data?.counts?.[k] ?? 0 }}</span>
      </button>
    </div>
    <button v-if="status === 'ditolak' && data?.can_handle && (data?.counts?.ditolak ?? 0) > 0" class="btn btn-ghost w-full !text-rose-600" :disabled="busy" @click="askDel = 'all'">Hapus semua yang ditolak ({{ data.counts.ditolak }})</button>
    <input v-model="q" placeholder="Cari nomor, kategori, atau nama siswa…" :class="inp">

    <Skeleton v-if="loading && !data" />
    <div v-else-if="error && !data" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ error }}</div>
    <p v-else-if="!data?.data.length" class="card p-5 text-sm muted">Tidak ada laporan.</p>

    <div v-else class="space-y-2">
      <button v-for="r in data.data" :key="r.uuid" class="card block w-full space-y-1 p-4 text-left text-sm" @click="openDetail(r.uuid)">
        <div class="flex items-center justify-between gap-2"><b>{{ r.ticket }} · {{ r.category }}</b><span class="shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold" :class="LP_STATUS[r.status]?.cls">{{ LP_STATUS[r.status]?.label }}</span></div>
        <div class="muted">{{ fmt(r.date) }}<template v-if="r.anonymous"> · anonim</template><template v-if="r.severity"> · {{ r.severity }}</template></div>
        <div v-if="r.students.length">{{ r.students.join(', ') }}<span v-if="r.students_total > r.students.length" class="muted"> +{{ r.students_total - r.students.length }}</span></div>
      </button>
      <div v-if="data.meta.pages > 1" class="flex items-center justify-between pt-1 text-sm">
        <button class="btn btn-ghost" :disabled="data.meta.page <= 1" @click="go(data.meta.page - 1)">‹ Sebelumnya</button>
        <span class="muted">{{ data.meta.page }} / {{ data.meta.pages }}</span>
        <button class="btn btn-ghost" :disabled="data.meta.page >= data.meta.pages" @click="go(data.meta.page + 1)">Berikutnya ›</button>
      </div>
    </div>

    <!-- Detail -->
    <div v-if="cur" class="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" @click.self="close">
      <div class="max-h-[92vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-t-2xl bg-white p-5 dark:bg-zinc-900 sm:rounded-2xl">
        <div class="flex items-start justify-between gap-3">
          <div><h2 class="text-lg font-bold">{{ cur.ticket }}</h2><p class="text-sm muted">{{ cur.category }} · {{ fmt(cur.date) }}<template v-if="cur.place"> · {{ cur.place }}</template></p></div>
          <button class="text-2xl leading-none muted" @click="close">×</button>
        </div>

        <div class="rounded-xl bg-slate-50 p-3 text-sm dark:bg-zinc-800">
          <div class="mb-1 text-xs font-semibold uppercase muted">Pelapor</div>
          <template v-if="cur.anonymous">Anonim (identitas disembunyikan)</template>
          <template v-else-if="cur.reporter">{{ cur.reporter.name }} · {{ cur.reporter.type }}<template v-if="cur.reporter.class"> · {{ cur.reporter.class }}</template></template>
        </div>

        <div class="whitespace-pre-line text-sm">{{ cur.description }}</div>

        <div v-if="cur.students.length" class="space-y-1 text-sm">
          <div class="text-xs font-semibold uppercase muted">Siswa terkait</div>
          <div v-for="s in cur.students" :key="s.name + s.role">{{ s.name }} <span class="muted">· {{ s.class ?? '-' }} · {{ s.role }}</span></div>
        </div>

        <div v-if="cur.files.length" class="grid grid-cols-3 gap-2">
          <a v-for="x in cur.files" :key="x.id" :href="imgs[x.id]" target="_blank" class="block aspect-square overflow-hidden rounded-xl bg-slate-100 dark:bg-zinc-800">
            <img v-if="imgs[x.id]" :src="imgs[x.id]" :alt="x.name" class="h-full w-full object-cover">
          </a>
        </div>

        <!-- Tindakan BK -->
        <div v-if="cur.can_handle" class="space-y-3 border-t border-slate-200 pt-4 dark:border-zinc-700">
          <div class="grid grid-cols-2 gap-3">
            <label class="block text-sm font-medium">Status
              <select v-model="f.status" :class="inp + ' mt-1'">
                <option value="diterima">Diterima (ACC)</option><option value="diproses">Diproses</option><option value="selesai">Selesai</option><option value="ditolak">Ditolak</option><option value="baru">Kembali ke Baru</option>
              </select>
            </label>
            <label class="block text-sm font-medium">Tingkat
              <select v-model="f.severity" :class="inp + ' mt-1'"><option value="">—</option><option value="ringan">Ringan</option><option value="sedang">Sedang</option><option value="berat">Berat</option></select>
            </label>
          </div>
          <label v-if="!cur.anonymous" class="block text-sm font-medium">Tanggapan untuk pelapor (terlihat pelapor)
            <textarea v-model="f.reply" rows="2" maxlength="1000" :class="inp + ' mt-1'" />
          </label>
          <label class="flex items-center gap-2 text-sm"><input v-model="f.notifyHome" type="checkbox"> Beri tahu wali kelas siswa terkait</label>
          <label v-if="f.notifyHome" class="block text-sm font-medium">Pesan untuk wali kelas (jangan sebut pelapor)
            <textarea v-model="f.homeroom" rows="2" maxlength="1000" :class="inp + ' mt-1'" />
          </label>
          <label class="block text-sm font-medium">Catatan tindak lanjut (rahasia, hanya BK/Waka/KS)
            <textarea v-model="f.note" rows="2" maxlength="2000" :class="inp + ' mt-1'" />
          </label>
          <div class="flex gap-2">
            <button class="btn btn-primary flex-1" :disabled="busy" @click="save">{{ busy ? 'Menyimpan…' : 'Simpan' }}</button>
            <button class="btn btn-ghost" :disabled="busy || !f.note.trim()" @click="addNote">Catatan saja</button>
          </div>
          <button v-if="['diterima', 'diproses', 'selesai'].includes(cur.status) && perms.can('discipline.manage')" class="btn btn-ghost w-full" @click="navigateTo('/poin?report=' + cur.uuid)">Beri poin pelanggaran…</button>
          <button v-if="cur.status === 'ditolak'" class="btn btn-ghost w-full !text-rose-600" :disabled="busy" @click="askDel = 'one'">Hapus laporan ini</button>
        </div>
        <p v-else class="text-xs muted">Mode baca saja.</p>

        <p v-if="err" class="text-sm text-rose-600 dark:text-rose-400">{{ err }}</p>
        <p v-if="ok" class="text-sm text-emerald-600">{{ ok }}</p>

        <div v-if="cur.notes.length" class="space-y-2 border-t border-slate-200 pt-4 text-sm dark:border-zinc-700">
          <div class="text-xs font-semibold uppercase muted">Riwayat</div>
          <div v-for="(n, i) in cur.notes" :key="i" class="rounded-lg px-3 py-2" :class="n.kind === 'status' ? 'bg-slate-50 text-xs dark:bg-zinc-800' : 'bg-amber-50 dark:bg-amber-500/10'">
            {{ n.body }}<div class="text-xs muted">{{ n.by ?? 'Sistem' }} · {{ n.created_at.slice(0, 16) }}</div>
          </div>
        </div>
      </div>
    </div>

    <ConfirmDialog
      :open="!!askDel" danger :busy="busy" confirm-label="Ya, hapus"
      :title="askDel === 'all' ? 'Hapus semua laporan yang ditolak?' : 'Hapus laporan ini?'"
      :text="askDel === 'all' ? `${data?.counts?.ditolak ?? 0} laporan beserta fotonya akan dihapus permanen.` : `${cur?.ticket ?? ''} beserta fotonya akan dihapus permanen dan tidak bisa dikembalikan.`"
      @confirm="doDelete" @cancel="askDel = null"
    />
  </div>
</template>
