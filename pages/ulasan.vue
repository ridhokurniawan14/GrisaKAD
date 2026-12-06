<script setup lang="ts">
import type { UlasanForm, UlasanTeacher } from '~/types/ulasan'

useHead({ title: 'Ulasan guru · GrisaKAD' })

const auth = useAuth()
const { data, error, loading, load } = useLoad(async () => (await auth.api<{ data: UlasanForm }>('id', '/api/v1/me/reviews')).data)

const cur = ref<UlasanTeacher | null>(null)
const stars = ref<Record<number, number>>({})
const comment = ref('')
const busy = ref(false)
const err = ref('')
const thanks = ref(false)

const total = computed(() => data.value?.teachers?.length ?? 0)
const doneN = computed(() => data.value?.teachers?.filter((t) => t.done).length ?? 0)
const complete = computed(() => (data.value?.questions ?? []).every((q) => (stars.value[q.id] ?? 0) > 0))
const bln = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const fmt = (ymd: string) => { const [y, m, d] = ymd.split('-').map(Number); return `${d} ${bln[m - 1]} ${y}` }

function start(t: UlasanTeacher) {
  if (t.done) return
  cur.value = t
  stars.value = {}
  comment.value = ''
  err.value = ''
  thanks.value = false
}

async function send() {
  if (!cur.value || !data.value) return
  if (!complete.value) { err.value = 'Beri bintang untuk semua pertanyaan.'; return }
  busy.value = true
  err.value = ''
  try {
    await auth.api('id', '/api/v1/me/reviews', { method: 'POST', body: {
      subject_id: cur.value.subject_id, teacher_id: cur.value.teacher_id,
      answers: (data.value.questions ?? []).map((q) => ({ question_id: q.id, stars: stars.value[q.id] })),
      comment: comment.value.trim() || null,
    } })
    cur.value = null
    thanks.value = true
    await load(true)
  } catch (e) { err.value = errorText(e) } finally { busy.value = false }
}
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-xl font-bold">Ulasan guru</h1>

    <Skeleton v-if="loading && !data" />
    <div v-else-if="error && !data" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ error }}</div>
    <div v-else-if="data && !data.open" class="card p-5 text-sm muted">Pengisian ulasan guru sedang ditutup.</div>

    <template v-else-if="data">
      <!-- Formulir -->
      <section v-if="cur" class="card space-y-5 p-5">
        <div>
          <button class="text-xs font-semibold text-amber-700 dark:text-amber-300" @click="cur = null">‹ Kembali</button>
          <div class="mt-1 text-lg font-bold">{{ cur.teacher }}</div>
          <div class="text-sm muted">{{ cur.subject }}</div>
        </div>

        <div v-for="q in data.questions" :key="q.id">
          <p class="mb-1 text-sm font-medium">{{ q.text }}</p>
          <StarRating v-model="stars[q.id]" :size="34" />
        </div>

        <div>
          <label class="mb-1 block text-sm font-medium">Saran atau komentar (boleh dikosongkan)</label>
          <textarea v-model="comment" rows="3" maxlength="500" class="w-full rounded-xl border border-slate-200 bg-transparent px-3 py-2.5 text-sm dark:border-zinc-700" placeholder="Tulis dengan sopan dan membangun." />
          <p class="mt-1 text-xs muted">Jangan menulis nama atau hal yang bisa membuat Anda dikenali.</p>
        </div>

        <p class="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200">
          Ulasan ini <b>anonim</b>. Guru, wali kelas, bahkan admin tidak bisa melihat siapa yang mengisi atau berapa bintang yang Anda berikan.
        </p>
        <p v-if="err" class="text-sm text-rose-600 dark:text-rose-400">{{ err }}</p>
        <button class="btn btn-primary w-full" :disabled="busy" @click="send">{{ busy ? 'Mengirim…' : 'Kirim ulasan' }}</button>
      </section>

      <!-- Daftar guru -->
      <template v-else>
        <div v-if="thanks" class="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200">Terima kasih! Ulasan terkirim.</div>

        <section class="card p-5">
          <div class="text-xs uppercase tracking-wide muted">{{ data.period?.title }}</div>
          <p class="mt-1 text-sm">Dibuka sampai <b>{{ fmt(data.period!.closes_on) }}</b>. Penilaianmu membantu guru dan sekolah menjadi lebih baik.</p>
          <div class="mt-3 flex items-center gap-2 text-sm"><span class="font-bold">{{ doneN }} dari {{ total }}</span> guru sudah dinilai</div>
          <div class="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800"><div class="h-full rounded-full bg-amber-500" :style="{ width: (total ? (doneN / total) * 100 : 0) + '%' }" /></div>
        </section>

        <div v-if="!data.teachers?.length" class="card p-5 text-sm muted">Belum ada guru yang bisa dinilai untuk kelasmu. Hubungi admin.</div>
        <ul class="card divide-y divide-slate-100 dark:divide-zinc-800">
          <li v-for="t in data.teachers" :key="t.teacher_id + t.subject_id">
            <button class="flex w-full items-center gap-3 px-4 py-3 text-left" :disabled="t.done" @click="start(t)">
              <div class="min-w-0 flex-1">
                <div class="truncate text-sm font-semibold">{{ t.teacher }}</div>
                <div class="truncate text-xs muted">{{ t.subject }}</div>
              </div>
              <span v-if="t.done" class="rounded-full bg-emerald-500 px-2.5 py-0.5 text-xs font-bold text-white">Sudah ✓</span>
              <span v-else class="text-xs font-semibold text-amber-700 dark:text-amber-300">Nilai ›</span>
            </button>
          </li>
        </ul>
      </template>
    </template>
  </div>
</template>
