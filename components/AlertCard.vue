<script setup lang="ts">
interface Al { id: number; student: { uuid: string; name: string; nisn: string }; class: string | null; from: string; to: string; days: number; ongoing: boolean; handled: boolean; note: string | null }

const auth = useAuth()
const list = useLoad(async () => (await auth.api<{ data: Al[] }>('id', '/api/v1/me/alerts')).data)

const open = computed(() => (list.data.value ?? []).filter(a => !a.handled))
const bln = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const fmt = (d: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d); return m ? `${Number(m[3])} ${bln[Number(m[2]) - 1]}` : d }

const target = ref<Al | null>(null)
const note = ref('')
const busy = ref(false)
const err = ref('')

function ask(a: Al) { target.value = a; note.value = ''; err.value = '' }
async function done() {
  if (!target.value) return
  busy.value = true
  err.value = ''
  try {
    await auth.api('id', `/api/v1/me/alerts/${target.value.id}/handle`, { method: 'POST', body: { note: note.value.trim() || null } })
    target.value = null
    await list.load(true)
  } catch (e) { err.value = errorText(e) } finally { busy.value = false }
}
</script>

<template>
  <section v-if="open.length" class="card border-rose-200 dark:border-rose-900/50">
    <div class="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 dark:border-zinc-800">
      <span class="flex items-center gap-2 text-sm font-bold text-rose-700 dark:text-rose-300"><Icon name="clock" /> Peringatan alpa berturut-turut</span>
      <span class="badge">{{ open.length }}</span>
    </div>
    <ul class="divide-y divide-slate-100 dark:divide-zinc-800">
      <li v-for="a in open" :key="a.id" class="flex items-center gap-3 px-4 py-2.5">
        <div class="min-w-0 flex-1">
          <div class="truncate text-sm font-semibold">{{ a.student.name }}<span v-if="a.class" class="muted font-normal"> · {{ a.class }}</span></div>
          <div class="text-xs muted">Alpa {{ a.days }} hari · {{ fmt(a.from) }} – {{ fmt(a.to) }}<template v-if="!a.ongoing"> · sudah masuk lagi</template></div>
        </div>
        <button class="btn btn-ghost !px-3 !py-1.5 text-xs" @click="ask(a)">Tindak lanjut</button>
      </li>
    </ul>
  </section>

  <Teleport to="body">
    <div v-if="target" class="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 p-4 sm:items-center" role="dialog" aria-modal="true" @click.self="target = null">
      <div class="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl dark:bg-zinc-900">
        <h3 class="text-base font-bold">Tandai sudah ditindaklanjuti</h3>
        <p class="mt-1 text-sm muted">{{ target.student.name }} — alpa {{ target.days }} hari berturut-turut.</p>
        <textarea v-model="note" rows="3" maxlength="500" class="mt-3 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm dark:border-zinc-700 dark:bg-zinc-800" placeholder="Catatan (opsional): mis. sudah dihubungi wali murid" />
        <p v-if="err" class="mt-2 text-xs text-rose-600">{{ err }}</p>
        <div class="mt-4 grid grid-cols-2 gap-2">
          <button class="btn btn-ghost" :disabled="busy" @click="target = null">Batal</button>
          <button class="btn btn-primary" :disabled="busy" @click="done">{{ busy ? 'Menyimpan…' : 'Simpan' }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
