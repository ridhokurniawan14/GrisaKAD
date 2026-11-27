import type { Brand } from '~/types'

const KEY = 'grisakad.brand'
const DEFAULT: Brand = { name: 'SMK PGRI 1 Giri Banyuwangi', address: '', logo: null, color: null }

/** Identitas sekolah (nama & logo) dari Identitas Sekolah di GrisaID. Dikenali sebelum login; disimpan di perangkat agar cepat tampil. */
export const useBrand = () => {
  const brand = useState<Brand>('brand', () => DEFAULT)

  function restore() {
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) brand.value = { ...DEFAULT, ...JSON.parse(raw) }
    } catch { /* abaikan */ }
  }

  async function refresh() {
    try {
      const res = await $fetch<{ data: Brand }>('/proxy/id/api/v1/branding', { headers: { Accept: 'application/json' } })
      brand.value = { ...DEFAULT, ...res.data }
      try { localStorage.setItem(KEY, JSON.stringify(brand.value)) } catch { /* penyimpanan penuh / diblokir */ }
    } catch { /* tetap pakai yang tersimpan */ }
  }

  return { brand, restore, refresh }
}
