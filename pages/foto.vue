<script setup lang="ts">
useHead({ title: 'Foto profil · GrisaKAD' })

const auth = useAuth()
const photo = usePhoto()
const input = ref<HTMLInputElement | null>(null)
const chosen = ref<File | null>(null)
const preview = ref<string | null>(null)
const error = ref('')
const done = ref(false)

const hasScope = computed(() => !auth.me.value || auth.me.value.scopes.includes('profile:write'))

onMounted(() => photo.load(true))
onBeforeUnmount(() => { if (preview.value) URL.revokeObjectURL(preview.value) })

function pick(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0] ?? null
  error.value = ''
  done.value = false
  if (preview.value) URL.revokeObjectURL(preview.value)
  chosen.value = null
  preview.value = null
  if (!f) return
  if (!/^image\//.test(f.type)) { error.value = 'Pilih berkas gambar (JPG atau PNG).'; return }
  chosen.value = f
  preview.value = URL.createObjectURL(f)
}

async function send() {
  if (!chosen.value) return
  error.value = ''
  try {
    await photo.upload(chosen.value)
    done.value = true
    chosen.value = null
    if (preview.value) URL.revokeObjectURL(preview.value)
    preview.value = null
    if (input.value) input.value.value = ''
  } catch (e: any) {
    error.value = e?.message ?? 'Gagal mengunggah foto.'
  }
}
</script>

<template>
  <div class="space-y-4">
    <NuxtLink to="/biodata" class="inline-flex items-center gap-1 text-sm font-medium text-amber-700 dark:text-amber-300"><Icon name="back" /> Kembali</NuxtLink>
    <h1 class="text-xl font-bold">Foto profil</h1>

    <section class="card p-5">
      <div class="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
        <div class="w-40 shrink-0">
          <div class="aspect-[3/4] overflow-hidden rounded-2xl bg-slate-100 dark:bg-zinc-800">
            <img v-if="preview || photo.pendingUrl.value || photo.approvedUrl.value" :src="preview || photo.pendingUrl.value || photo.approvedUrl.value || ''" alt="Foto profil" class="h-full w-full object-cover" style="object-position: center 30%">
            <div v-else class="flex h-full items-center justify-center p-3 text-center text-xs muted">Belum ada foto</div>
          </div>
          <div class="mt-2 text-center text-xs muted">
            <template v-if="preview">Pratinjau (belum dikirim)</template>
            <template v-else-if="photo.status.value?.pending">Foto baru</template>
            <template v-else-if="photo.status.value?.approved">Foto saat ini</template>
          </div>
        </div>

        <div class="min-w-0 flex-1 space-y-3 text-sm">
          <div v-if="photo.status.value?.pending" class="rounded-xl bg-amber-50 p-3 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
            <div class="font-semibold">Menunggu persetujuan operator</div>
            <p class="mt-0.5 text-xs">Foto yang tampil di aplikasi tetap foto sebelumnya sampai foto baru disetujui.</p>
          </div>
          <div v-else-if="photo.status.value?.rejected" class="rounded-xl bg-rose-50 p-3 text-rose-900 dark:bg-rose-500/10 dark:text-rose-200">
            <div class="font-semibold">Foto sebelumnya ditolak</div>
            <p v-if="photo.status.value.rejected.reason" class="mt-0.5 text-xs">Alasan: {{ photo.status.value.rejected.reason }}</p>
            <p class="mt-0.5 text-xs">Silakan unggah foto yang baru.</p>
          </div>
          <div v-else-if="photo.status.value?.approved" class="rounded-xl bg-emerald-50 p-3 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200">
            <div class="font-semibold">Foto sudah disetujui</div>
          </div>

          <ul class="list-disc space-y-1 pl-5 text-xs muted">
            <li>Foto bebas rapi: berpakaian sopan, wajah terlihat jelas.</li>
            <li>Latar polos dan cahaya cukup. Jangan memakai filter.</li>
            <li>Posisi tegak (potret). Foto dipotong otomatis dengan rasio 3:4 dari tengah.</li>
            <li>Format JPG atau PNG, maksimal 6 MB.</li>
          </ul>

          <div v-if="!hasScope" class="rounded-xl bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
            Fitur ini perlu masuk ulang sekali.
            <button class="mt-2 block font-semibold underline" @click="auth.logout()">Keluar dan masuk lagi</button>
          </div>

          <template v-else>
            <input ref="input" type="file" accept="image/jpeg,image/png,image/webp" class="hidden" @change="pick">
            <div class="flex flex-wrap gap-2">
              <button class="btn btn-ghost" :disabled="photo.busy.value" @click="input?.click()">{{ chosen ? 'Pilih foto lain' : 'Pilih foto' }}</button>
              <button v-if="chosen" class="btn btn-primary" :disabled="photo.busy.value" @click="send">{{ photo.busy.value ? 'Mengunggah…' : 'Kirim untuk disetujui' }}</button>
            </div>
          </template>

          <p v-if="error" class="text-sm text-rose-600 dark:text-rose-400">{{ error }}</p>
          <p v-if="done" class="text-sm text-emerald-600 dark:text-emerald-400">Foto terkirim. Menunggu persetujuan operator.</p>
        </div>
      </div>
    </section>
  </div>
</template>
