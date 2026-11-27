<script setup lang="ts">
definePageMeta({ layout: 'blank' })

const auth = useAuth()
const { brand } = useBrand()
const busy = ref(false)
const error = ref('')

async function go() {
  busy.value = true
  error.value = ''
  try { await auth.login() } catch { busy.value = false; error.value = 'Tidak bisa memulai login. Muat ulang halaman lalu coba lagi.' }
}
</script>

<template>
  <div class="flex min-h-dvh items-center justify-center px-4 py-10">
    <div class="card w-full max-w-sm p-7 text-center">
      <BrandMark size="lg" stacked />
      <p class="mt-2 text-sm muted">{{ brand.name }}</p>

      <p class="mt-7 text-sm muted">Masuk dengan akun GrisaID.<br>Siswa memakai NISN, guru memakai email.</p>

      <button class="btn btn-primary mt-6 w-full py-3 text-base" :disabled="busy" @click="go">
        {{ busy ? 'Mengalihkan…' : 'Masuk dengan GrisaID' }}
      </button>
      <p v-if="error" class="mt-3 text-sm text-rose-600 dark:text-rose-400">{{ error }}</p>
    </div>
  </div>
</template>
