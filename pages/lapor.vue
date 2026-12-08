<script setup lang="ts">
import type { LpCategory, LpHomeroom, LpMine, LpStudent } from '~/types/laporan'
import { LP_STATUS } from '~/types/laporan'

useHead({ title: 'Lapor · GrisaKAD' })

const auth = useAuth()
const isTeacher = computed(() => auth.me.value?.type === 'teacher')
const meta = useLoad(async () => (await auth.api<{ data: { categories: LpCategory[] } }>('id', '/api/v1/me/reports/meta')).data.categories)
const mine = useLoad(async () => (await auth.api<{ data: LpMine[] }>('id', '/api/v1/me/reports/mine')).data)
const home = useLoad(async () => (isTeacher.value && auth.me.value?.classrooms?.length ? (await auth.api<{ data: LpHomeroom[] }>('id', '/api/v1/me/reports/homeroom')).data : []))

const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10)
const open = ref(false)
const form = reactive({ category_id: 0, incident_date: today, place: '', description: '', is_anonymous: false })
const picked = ref<(LpStudent & { role: 'terlapor' | 'korban' })[]>([])
const files = ref<File[]>([])
const q = ref('')
const found = ref<LpStudent[]>([])
const busy = ref(false)
const err = ref('')
const done = ref<{ ticket: string; anonymous: boolean } | null>(null)

let timer: ReturnType<typeof setTimeout> | undefined
watch(q, (v) => {
  clearTimeout(timer)
  if (v.trim().length < 3) { found.value = []; return }
  timer = setTimeout(async () => {
    try { found.value = (await auth.api<{ data: LpStudent[] }>('id', `/api/v1/me/reports/students?q=${encodeURIComponent(v.trim())}`)).data } catch { found.value = [] }
  }, 350)
})

function add(s: LpStudent, role: 'terlapor' | 'korban') {
  if (!picked.value.some((p) => p.uuid === s.uuid)) picked.value.push({ ...s, role })
  q.value = ''; found.value = []
}
/** Perkecil foto di HP sebelum dikirim (maks. 1280 px, JPEG 75%) → hemat kuota & storage. */
async function shrink(file: File, maxSide = 1280): Promise<File> {
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height))
    const c = document.createElement('canvas')
    c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale)
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
    const blob: Blob | null = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.75))
    if (!blob || blob.size >= file.size) return file
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })
  } catch { return file }
}
async function onFiles(e: Event) {
  const el = e.target as HTMLInputElement
  const list = Array.from(el.files ?? [])
  el.value = ''
  const small = await Promise.all(list.map((f) => shrink(f)))
  files.value = [...files.value, ...small].slice(0, 3)
}

function reset() {
  Object.assign(form, { category_id: 0, incident_date: today, place: '', description: '', is_anonymous: false })
  picked.value = []; files.value = []; q.value = ''; found.value = []; err.value = ''
}
function openForm() { reset(); done.value = null; open.value = true }

async function send() {
  err.value = ''
  if (!form.category_id) { err.value = 'Pilih kategori.'; return }
  if (form.description.trim().length < 10) { err.value = 'Ceritakan kejadiannya minimal 10 huruf.'; return }
  busy.value = true
  try {
    const body = new FormData()
    body.append('category_id', String(form.category_id))
    body.append('incident_date', form.incident_date)
    if (form.place.trim()) body.append('place', form.place.trim())
    body.append('description', form.description.trim())
    body.append('is_anonymous', form.is_anonymous ? '1' : '0')
    picked.value.forEach((s, i) => { body.append(`students[${i}][uuid]`, s.uuid); body.append(`students[${i}][role]`, s.role) })
    files.value.forEach((f) => body.append('files[]', f))
    const res = await auth.api<{ data: { ticket: string; anonymous: boolean } }>('id', '/api/v1/me/reports', { method: 'POST', body })
    done.value = res.data
    open.value = false
    await mine.load(true)
  } catch (e) { err.value = errorText(e) } finally { busy.value = false }
}

const bln = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const fmt = (ymd: string) => { const [y, m, d] = ymd.slice(0, 10).split('-').map(Number); return `${d} ${bln[m - 1]} ${y}` }
const inp = 'w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2.5 dark:border-zinc-700'
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between gap-3">
      <h1 class="text-xl font-bold">Lapor</h1>
      <button class="btn btn-primary" @click="openForm">+ Buat laporan</button>
    </div>
    <p class="text-sm muted">Lihat atau alami perundungan, kekerasan, atau hal lain yang perlu ditangani? Laporkan di sini. Laporan hanya dibaca BK dan pihak sekolah yang berwenang. Kamu boleh menyembunyikan namamu.</p>

    <div v-if="done" class="card border-2 !border-emerald-400 p-4 text-sm">
      <div class="font-bold">Laporan terkirim ✓</div>
      <p>Nomor laporan: <b>{{ done.ticket }}</b></p>
      <p v-if="done.anonymous" class="muted">Kamu memilih anonim, jadi laporan ini tidak akan muncul di daftar “Laporan saya”. Catat nomornya bila perlu.</p>
    </div>

    <!-- Pesan BK untuk wali kelas -->
    <section v-if="home.data.value?.length" class="space-y-2">
      <h2 class="font-bold">Info dari BK untuk wali kelas</h2>
      <div v-for="h in home.data.value" :key="h.ticket + h.student" class="card space-y-1 p-4 text-sm">
        <div class="flex items-center justify-between gap-2"><b>{{ h.student }} · {{ h.class }}</b><span class="rounded-full px-2 py-0.5 text-xs font-semibold" :class="LP_STATUS[h.status]?.cls">{{ LP_STATUS[h.status]?.label }}</span></div>
        <div class="muted">{{ h.category }} · {{ fmt(h.incident_date) }} · {{ h.role }}</div>
        <p>{{ h.homeroom_note }}</p>
      </div>
    </section>

    <section class="space-y-2">
      <h2 class="font-bold">Laporan saya</h2>
      <Skeleton v-if="mine.loading.value && !mine.data.value" />
      <p v-else-if="!mine.data.value?.length" class="card p-4 text-sm muted">Belum ada laporan.</p>
      <div v-for="m in mine.data.value" :key="m.ticket" class="card space-y-1 p-4 text-sm">
        <div class="flex items-center justify-between gap-2"><b>{{ m.ticket }}</b><span class="rounded-full px-2 py-0.5 text-xs font-semibold" :class="LP_STATUS[m.status]?.cls">{{ LP_STATUS[m.status]?.label }}</span></div>
        <div class="muted">{{ m.category }} · {{ fmt(m.incident_date) }}</div>
        <p v-if="m.reply_to_reporter" class="rounded-lg bg-slate-50 p-2 dark:bg-zinc-800"><b>Tanggapan BK:</b> {{ m.reply_to_reporter }}</p>
      </div>
    </section>

    <!-- Formulir -->
    <div v-if="open" class="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" @click.self="open = false">
      <div class="max-h-[92vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-t-2xl bg-white p-5 dark:bg-zinc-900 sm:rounded-2xl">
        <div class="flex items-center justify-between"><h2 class="text-lg font-bold">Buat laporan</h2><button class="text-2xl leading-none muted" @click="open = false">×</button></div>

        <label class="block text-sm font-medium">Kategori
          <select v-model.number="form.category_id" :class="inp + ' mt-1'">
            <option :value="0" disabled>Pilih kategori…</option>
            <option v-for="c in meta.data.value ?? []" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </label>

        <div class="grid grid-cols-2 gap-3">
          <label class="block text-sm font-medium">Tanggal kejadian<input v-model="form.incident_date" type="date" :max="today" :class="inp + ' mt-1'"></label>
          <label class="block text-sm font-medium">Tempat<input v-model="form.place" maxlength="120" placeholder="Kantin, kelas…" :class="inp + ' mt-1'"></label>
        </div>

        <label class="block text-sm font-medium">Kronologi
          <textarea v-model="form.description" rows="5" maxlength="4000" placeholder="Apa yang terjadi, kapan, siapa saja yang terlibat…" :class="inp + ' mt-1'" />
        </label>

        <div class="space-y-2">
          <div class="text-sm font-medium">Siswa yang terlibat (opsional)</div>
          <input v-model="q" placeholder="Cari nama siswa (min. 3 huruf)…" :class="inp">
          <div v-if="found.length" class="divide-y rounded-xl border border-slate-200 dark:divide-zinc-700 dark:border-zinc-700">
            <div v-for="s in found" :key="s.uuid" class="flex items-center justify-between gap-2 px-3 py-2 text-sm">
              <span class="min-w-0 truncate">{{ s.name }} <span class="muted">· {{ s.class ?? '-' }}</span></span>
              <span class="flex shrink-0 gap-1"><button class="btn btn-ghost !px-2 !py-1 text-xs" @click="add(s, 'terlapor')">+ Terlapor</button><button class="btn btn-ghost !px-2 !py-1 text-xs" @click="add(s, 'korban')">+ Korban</button></span>
            </div>
          </div>
          <div v-for="(s, i) in picked" :key="s.uuid" class="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm dark:bg-zinc-800">
            <span>{{ s.name }} <span class="muted">· {{ s.class ?? '-' }} · {{ s.role }}</span></span>
            <button class="text-rose-600" @click="picked.splice(i, 1)">Hapus</button>
          </div>
        </div>

        <div class="space-y-2">
          <div class="text-sm font-medium">Foto bukti (opsional, maks. 3)</div>
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple class="text-sm" :disabled="files.length >= 3" @change="onFiles">
          <div v-for="(f, i) in files" :key="i" class="flex items-center justify-between text-sm"><span class="truncate">{{ f.name }}</span><button class="text-rose-600" @click="files.splice(i, 1)">Hapus</button></div>
        </div>

        <label class="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm dark:bg-amber-500/10">
          <input v-model="form.is_anonymous" type="checkbox" class="mt-1">
          <span><b>Sembunyikan nama saya.</b> Identitasmu tidak akan terlihat oleh siapa pun, termasuk BK. Kamu juga tidak bisa melihat tanggapan di aplikasi.</span>
        </label>

        <p v-if="err" class="text-sm text-rose-600 dark:text-rose-400">{{ err }}</p>
        <button class="btn btn-primary w-full" :disabled="busy" @click="send">{{ busy ? 'Mengirim…' : 'Kirim laporan' }}</button>
      </div>
    </div>
  </div>
</template>