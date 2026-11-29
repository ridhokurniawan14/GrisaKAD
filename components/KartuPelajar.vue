<script setup lang="ts">
import type { CardData } from '~/types'

/**
 * Kartu pelajar digital, rasio CR80 (1011×638). Template gambar (dari admin) hanya latar; kop sekolah,
 * foto, data, dan QR digambar di sini dengan posisi (px dari desain 1011×638):
 *   kop   y70–182 · foto x60 y205 240×320 · data x330 y205 lebar 440 · QR depan x805 y215 170×170
 */
const props = defineProps<{
  card: CardData
  photoUrl: string | null
  frontUrl: string | null
  backUrl: string | null
  qr: string | null
  logo?: string | null
}>()

const flipped = ref(false)
const s = computed(() => props.card.student)
const hasTpl = computed(() => !!(props.frontUrl || props.backUrl))
const color = computed(() => (hasTpl.value ? props.card.template.text_color : '#ffffff'))

const ttl = computed(() => [s.value.birth_place, s.value.birth_date ? tanggalLahir(s.value.birth_date) : ''].filter(Boolean).join(', ') || '-')
const berlaku = computed(() => (props.card.valid_until ? tanggalLahir(props.card.valid_until) : 'Hingga menjadi alumni'))

const rows = computed<[string, string][]>(() => [
  ['NISN', s.value.nisn ?? '-'],
  ['NIS', s.value.nis ?? '-'],
  ['TTL', ttl.value],
  ['Kelas', (s.value.class ?? '-') + (s.value.entry_year ? ` · Angkatan ${s.value.entry_year}` : '')],
  ['Jurusan', s.value.major ?? '-'],
  ['Berlaku s.d.', berlaku.value],
])

const NOTES = [
  'Kartu pelajar digital ini sah dan aktif selama pemilik masih tercatat sebagai siswa, hingga menjadi alumni.',
  'Kartu bersifat pribadi dan tidak boleh dipindahtangankan atau digunakan oleh orang lain.',
  'Keaslian kartu dapat diperiksa dengan memindai kode QR pada bagian depan.',
  'Jika kartu atau akun hilang, segera lapor ke operator sekolah.',
]

const pct = (v: number, total: number) => `${(v / total) * 100}%`
const zone = (x: number, y: number, w: number, h: number) => ({ left: pct(x, 1011), top: pct(y, 638), width: pct(w, 1011), height: pct(h, 638) })
const cq = (px: number) => `${(px / 1011) * 100}cqw`
const line = { left: pct(44, 1011), width: pct(923, 1011), height: '0.3cqw', background: 'currentColor', opacity: 0.35 }
</script>

<template>
  <div class="mx-auto w-full max-w-xl select-none" style="perspective: 1400px">
    <button
      type="button"
      class="relative block w-full rounded-[2.4%/3.8%] text-left shadow-xl outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
      style="aspect-ratio: 1011 / 638; transition: transform .7s cubic-bezier(.2,.7,.2,1); transform-style: preserve-3d; container-type: inline-size"
      :style="{ transform: flipped ? 'rotateY(180deg)' : 'none' }"
      :aria-label="flipped ? 'Kartu bagian belakang. Ketuk untuk membalik.' : 'Kartu bagian depan. Ketuk untuk membalik.'"
      @click="flipped = !flipped"
    >
      <!-- DEPAN -->
      <div class="absolute inset-0 overflow-hidden rounded-[2.4%/3.8%]" style="backface-visibility: hidden; -webkit-backface-visibility: hidden" :style="{ color }">
        <img v-if="frontUrl" :src="frontUrl" alt="" class="absolute inset-0 h-full w-full object-cover">
        <div v-else class="absolute inset-0 bg-gradient-to-br from-amber-500 via-amber-600 to-orange-700" />

        <!-- Kop -->
        <img v-if="logo" :src="logo" alt="" class="absolute object-contain" :style="zone(44, 72, 92, 92)">
        <div class="absolute" :style="{ left: pct(logo ? 152 : 44, 1011), top: pct(70, 638), width: pct(logo ? 815 : 923, 1011) }">
          <div class="truncate font-extrabold uppercase leading-tight" :style="{ fontSize: cq(33) }">{{ card.school.name }}</div>
          <div class="font-bold uppercase leading-tight opacity-80" :style="{ fontSize: cq(19), letterSpacing: '0.18em' }">Kartu Pelajar Digital</div>
          <div class="mt-[0.5cqw] leading-tight opacity-80" :style="{ fontSize: cq(17), display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }">{{ card.school.address }}</div>
        </div>
        <div class="absolute" :style="{ ...line, top: pct(180, 638) }" />

        <!-- Foto -->
        <div class="absolute overflow-hidden rounded-[6%/4.5%] bg-white/30 ring-2 ring-white/70" :style="zone(60, 205, 240, 320)">
          <img v-if="photoUrl" :src="photoUrl" alt="Foto siswa" class="h-full w-full object-cover" style="object-position: center 25%">
        </div>

        <!-- Data -->
        <div class="absolute" :style="{ left: pct(330, 1011), top: pct(203, 638), width: pct(450, 1011) }">
          <div class="font-extrabold leading-tight" :style="{ fontSize: cq(34) }">{{ s.full_name }}</div>
          <dl class="mt-[1cqw]" :style="{ fontSize: cq(22) }">
            <div v-for="[k, v] in rows" :key="k" class="flex gap-[0.8cqw] py-[0.3cqw] leading-tight">
              <dt class="shrink-0 opacity-75" :style="{ width: cq(138) }">{{ k }}</dt>
              <dd class="min-w-0 font-semibold">: {{ v }}</dd>
            </div>
          </dl>
        </div>

        <!-- QR -->
        <div v-if="qr" class="absolute" :style="zone(805, 215, 170, 195)">
          <div class="rounded-[6%] bg-white p-[3%]" :style="{ aspectRatio: '1 / 1' }">
            <img :src="qr" alt="Kode QR NISN" class="h-full w-full" style="image-rendering: pixelated">
          </div>
          <div class="mt-[0.8cqw] text-center font-semibold leading-tight opacity-80" :style="{ fontSize: cq(14) }">Pindai untuk verifikasi</div>
        </div>
      </div>

      <!-- BELAKANG -->
      <div class="absolute inset-0 overflow-hidden rounded-[2.4%/3.8%]" style="backface-visibility: hidden; -webkit-backface-visibility: hidden; transform: rotateY(180deg)" :style="{ color }">
        <img v-if="backUrl" :src="backUrl" alt="" class="absolute inset-0 h-full w-full object-cover">
        <div v-else class="absolute inset-0 bg-gradient-to-br from-orange-700 via-amber-600 to-amber-500" />

        <img v-if="logo" :src="logo" alt="" class="absolute object-contain" :style="zone(140, 80, 84, 84)">
        <div class="absolute" :style="{ left: pct(logo ? 240 : 140, 1011), top: pct(88, 638), width: pct(logo ? 620 : 730, 1011) }">
          <div class="font-extrabold uppercase leading-tight" :style="{ fontSize: cq(30) }">{{ card.school.name }}</div>
          <div class="font-bold uppercase opacity-80" :style="{ fontSize: cq(18), letterSpacing: '0.18em' }">Kartu Pelajar Digital</div>
        </div>
        <div class="absolute" :style="{ ...line, left: pct(140, 1011), width: pct(731, 1011), top: pct(184, 638) }" />

        <ol class="absolute list-decimal space-y-[0.9cqw] pl-[2.4cqw] leading-snug" :style="{ left: pct(140, 1011), top: pct(206, 638), width: pct(731, 1011), fontSize: cq(21) }">
          <li v-for="n in NOTES" :key="n">{{ n }}</li>
        </ol>

        <div class="absolute text-center leading-tight opacity-80" :style="{ left: pct(120, 1011), top: pct(548, 638), width: pct(771, 1011), fontSize: cq(17) }">
          {{ card.school.address }}<template v-if="card.school.phone"> · Telp. {{ card.school.phone }}</template>
        </div>
      </div>
    </button>

    <p class="mt-3 text-center text-xs muted">Ketuk kartu untuk membaliknya</p>
  </div>
</template>
