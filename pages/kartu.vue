<script setup lang="ts">
import type { CardData } from '~/types'

useHead({ title: 'Kartu pelajar · GrisaKAD' })

const auth = useAuth()
const photo = usePhoto()
const { brand } = useBrand()

const frontUrl = ref<string | null>(null)
const backUrl = ref<string | null>(null)
const qr = ref<string | null>(null)

async function blobOf(side: 'front' | 'back'): Promise<string | null> {
  try {
    const b = await auth.api<Blob>('id', `/api/v1/me/card/template/${side}`, { responseType: 'blob' })
    return URL.createObjectURL(b)
  } catch { return null }
}

const free = () => { for (const u of [frontUrl.value, backUrl.value]) if (u) URL.revokeObjectURL(u); frontUrl.value = backUrl.value = null }

const { data, error, loading, updatedAt, load } = useLoad(async () => {
  const card = (await auth.api<{ data: CardData }>('id', '/api/v1/me/card')).data
  await photo.load()
  free()
  if (card.eligible) {
    ;[frontUrl.value, backUrl.value] = await Promise.all([
      card.template.front ? blobOf('front') : Promise.resolve(null),
      card.template.back ? blobOf('back') : Promise.resolve(null),
    ])
    if (card.student.nisn) {
      const QR = (await import('qrcode')).default
      qr.value = await QR.toDataURL(card.student.nisn, { margin: 0, width: 480, errorCorrectionLevel: 'M' })
    }
  }
  return card
})

onBeforeUnmount(free)
</script>

<template>
  <div class="space-y-4">
    <NuxtLink to="/" class="inline-flex items-center gap-1 text-sm font-medium text-amber-700 dark:text-amber-300"><Icon name="back" /> Beranda</NuxtLink>
    <h1 class="text-xl font-bold">Kartu pelajar</h1>
    <LoadBar :loading="loading" :updated-at="updatedAt" @refresh="load()" />

    <Skeleton v-if="loading && !data" />
    <div v-else-if="error && !data" class="card p-5 text-sm text-rose-600 dark:text-rose-400">{{ error }}</div>

    <template v-else-if="data">
      <section v-if="!data.eligible" class="card space-y-3 p-5 text-sm">
        <div class="font-semibold">Foto profil dibutuhkan</div>
        <p class="muted">Kartu pelajar digital baru muncul setelah foto profilmu diunggah dan disetujui operator.</p>
        <NuxtLink to="/foto" class="btn btn-primary inline-flex">{{ photo.status.value?.pending ? 'Lihat status foto' : 'Unggah foto profil' }}</NuxtLink>
      </section>

      <KartuPelajar v-else :card="data" :photo-url="photo.approvedUrl.value" :front-url="frontUrl" :back-url="backUrl" :qr="qr" :logo="brand.logo" />
    </template>
  </div>
</template>
