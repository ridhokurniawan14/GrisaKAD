<script setup lang="ts">
import type { CorrectionField, CorrectionRow } from '~/types'

useHead({ title: 'Ajukan perbaikan data · GrisaKAD' })

const auth = useAuth()
const { data, error, loading, updatedAt, load } = useLoad(async () => (await auth.api<{ data: { fields: CorrectionField[]; requests: CorrectionRow[] } }>('id', '/api/v1/me/corrections')).data)

const field = ref('')
const value = ref('')
const note = ref('')
const kk = ref<File | null>(null)
const kkInput = ref<HTMLInputElement | null>(null)
const busy = ref(false)
const msg = ref('')
const err = ref('')

const hasScope = computed(() => !auth.me.value || auth.me.value.scopes.includes('profile:write'))
const selected = computed(() => data.value?.fields.find((f) => f.key === field.value) ?? null)
const pendingKeys = computed(() => new Set((data.value?.requests ?? []).filter((r) => r.status === 'pending').map((r) => r.field)))

watch(field, () => { value.value = selected.value?.current ?? ''; err.value = ''; msg.value = '' })

const show = (f: CorrectionField | null, v: string | null) => {
  if (!v) return '(kosong)'
  if (f?.kind === 'gender') return v === 'L' ? 'Laki-laki' : v === 'P' ? 'Perempuan' : v
  if (f?.kind === 'date') return tanggalLahir(v)
  return v
}
const showRow = (r: CorrectionRow, v: string | null) => show(data.value?.fields.find((f) => f.key === r.field) ?? null, v)

function pick(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0] ?? null
  err.value = ''
  kk.value = null
  if (!f) return
  if (!/^(image\/|application\/pdf)/.test(f.type)) { err.value = 'Berkas KK harus foto (JPG/PNG) atau PDF.'; return }
  if (f.size > 12 * 1024 * 1024) { err.value = 'Berkas terlalu besar.'; return }
  kk.value = f
}

/** Foto KK dari kamera diperkecil di perangkat; PDF dikirim apa adanya. */
async function prepare(f: File): Promise<Blob> {
  if (f.type === 'application/pdf') {
    if (f.size > 6 * 1024 * 1024) throw new Error('PDF maksimal 6 MB.')
    return f
  }
  const bmp = await createImageBitmap(f).catch(() => { throw new Error('Foto tidak dapat dibaca.') })
  const scale = Math.min(1, 2200 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  return await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Gagal memproses foto.'))), 'image/jpeg', 0.85))
}

async function send() {
  err.value = ''; msg.value = ''
  if (!field.value || !value.value.trim()) { err.value = 'Pilih data dan isi nilai yang benar.'; return }
  if (!kk.value) { err.value = 'Lampirkan foto atau PDF Kartu Keluarga (KK).'; return }
  busy.value = true
  try {
    const body = new FormData()
    body.append('field', field.value)
    body.append('proposed_value', value.value.trim())
    if (note.value.trim()) body.append('note', note.value.trim())
    const blob = await prepare(kk.value)
    body.append('kk', blob, kk.value.type === 'application/pdf' ? 'kk.pdf' : 'kk.jpg')
    await auth.api('id', '/api/v1/me/corrections', { method: 'POST', body })
    msg.value = 'Pengajuan terkirim. Operator akan memeriksanya.'
    field.value = ''; value.value = ''; note.value = ''; kk.value = null
    if (kkInput.value) kkInput.value.value = ''
    await load(true)
  } catch (e: any) {
    const s = e?.status ?? e?.response?.status
    if (e instanceof Error && !s) err.value = e.message
    else if (s === 403) err.value = 'Fitur ini perlu masuk ulang sekali. Keluar lalu masuk lagi.'
    else if (s === 429) err.value = 'Terlalu sering mengajukan. Coba lagi nanti.'
    else if (s === 422) err.value = Object.values(e?.data?.errors ?? {}).flat()[0] as string || e?.data?.message || 'Data tidak dapat diterima.'
    else err.value = 'Gagal mengirim pengajuan. Coba lagi.'
  } finally {
    busy.value = false
  }
}

const BADGE: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  approved: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  rejected: 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300',
}
const LABEL: Record<string, string> = { pending: 'Menunggu', approved: 'Disetujui', rejected: 'Ditolak' }
</script>

<template>
  <div class="space-y-4">
    <NuxtLink to="/biodata" class="inline-flex items-center gap-1 text-sm font-medium text-amber-700 dark:text-amber-300"><Icon name="back" /> Biodata</NuxtLink>
    <h1 class="text-xl font-bold">Ajukan perbaikan data</h1>
    <LoadBar :loading="loading" :updated-at="updatedAt" @refresh="load()" />

    <Skeleton v-if="loading && !data" />
    <div v-else-if="error && !data" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ error }}</div>

    <template v-else-if="data">
      <section class="rounded-2xl border border-amber-300/60 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
        Pilih data yang salah, isi yang benar, lalu lampirkan <strong>foto atau PDF Kartu Keluarga (KK)</strong> sebagai bukti. Operator akan memeriksa; data baru berlaku setelah disetujui. Berkas KK dihapus setelah diperiksa.
      </section>

      <section v-if="!hasScope" class="card p-5 text-sm">
        Fitur ini perlu masuk ulang sekali.
        <button class="mt-2 block font-semibold underline" @click="auth.logout()">Keluar dan masuk lagi</button>
      </section>

      <section v-else class="card space-y-4 p-5 text-sm">
        <label class="block">
          <span class="mb-1 block font-medium">Data yang salah</span>
          <select v-model="field" class="w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2.5 dark:border-zinc-700">
            <option value="" disabled>Pilih data…</option>
            <option v-for="f in data.fields" :key="f.key" :value="f.key" :disabled="pendingKeys.has(f.key)">{{ f.label }}{{ pendingKeys.has(f.key) ? ' (menunggu)' : '' }}</option>
          </select>
        </label>

        <template v-if="selected">
          <div class="rounded-xl bg-slate-50 p-3 dark:bg-zinc-800/60">
            <div class="text-xs muted">Data saat ini</div>
            <div class="font-medium">{{ show(selected, selected.current) }}</div>
          </div>

          <label class="block">
            <span class="mb-1 block font-medium">Seharusnya</span>
            <select v-if="selected.kind === 'gender'" v-model="value" class="w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2.5 dark:border-zinc-700">
              <option value="L">Laki-laki</option><option value="P">Perempuan</option>
            </select>
            <input v-else-if="selected.kind === 'date'" v-model="value" type="date" class="w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2.5 dark:border-zinc-700">
            <input v-else v-model="value" :type="selected.kind === 'phone' ? 'tel' : 'text'" maxlength="255" class="w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2.5 dark:border-zinc-700">
          </label>

          <label class="block">
            <span class="mb-1 block font-medium">Catatan (boleh kosong)</span>
            <textarea v-model="note" rows="2" maxlength="300" class="w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2.5 dark:border-zinc-700" placeholder="Misal: huruf terakhir pada KK tertulis…" />
          </label>

          <div>
            <span class="mb-1 block font-medium">Kartu Keluarga (wajib)</span>
            <input ref="kkInput" type="file" accept="image/*,application/pdf" class="hidden" @change="pick">
            <button type="button" class="btn btn-ghost" @click="kkInput?.click()">{{ kk ? 'Ganti berkas' : 'Pilih foto / PDF KK' }}</button>
            <span v-if="kk" class="ml-2 break-all text-xs muted">{{ kk.name }}</span>
          </div>

          <button class="btn btn-primary w-full" :disabled="busy" @click="send">{{ busy ? 'Mengirim…' : 'Kirim pengajuan' }}</button>
        </template>

        <p v-if="err" class="text-rose-600 dark:text-rose-400">{{ err }}</p>
        <p v-if="msg" class="text-emerald-600 dark:text-emerald-400">{{ msg }}</p>
      </section>

      <section v-if="data.requests.length" class="card">
        <h3 class="border-b border-slate-100 px-4 py-3 text-sm font-bold dark:border-zinc-800">Pengajuan saya</h3>
        <ul class="divide-y divide-slate-100 dark:divide-zinc-800">
          <li v-for="r in data.requests" :key="r.id" class="space-y-1 px-4 py-3 text-sm">
            <div class="flex items-center justify-between gap-3">
              <span class="font-semibold">{{ r.label }}</span>
              <span class="rounded-full px-2.5 py-0.5 text-xs font-semibold" :class="BADGE[r.status]">{{ LABEL[r.status] }}</span>
            </div>
            <div class="muted">{{ showRow(r, r.current) }} → <span class="font-medium text-current">{{ showRow(r, r.proposed) }}</span></div>
            <div v-if="r.status === 'rejected' && r.reject_reason" class="text-xs text-rose-600 dark:text-rose-400">Alasan: {{ r.reject_reason }}</div>
            <div class="text-xs muted">{{ tanggal(r.reviewed_at ?? r.created_at) }}</div>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>
