import type { PhotoStatus } from '~/types'

const EMPTY: PhotoStatus = { approved: false, pending: false, rejected: null }

/** Foto profil siswa: status, gambar yang disetujui, dan unggah baru (menunggu persetujuan operator). */
export const usePhoto = () => {
  const auth = useAuth()
  const status = useState<PhotoStatus | null>('photo.status', () => null)
  const approvedUrl = useState<string | null>('photo.approved', () => null)
  const pendingUrl = useState<string | null>('photo.pending', () => null)
  const busy = useState('photo.busy', () => false)

  const revoke = (u: string | null) => { if (u) URL.revokeObjectURL(u) }

  async function blob(v: 'approved' | 'pending'): Promise<string | null> {
    try {
      const b = await auth.api<Blob>('id', `/api/v1/me/photo/file?v=${v}`, { responseType: 'blob' })
      return URL.createObjectURL(b)
    } catch { return null }
  }

  async function load(force = false) {
    if (status.value && !force) return
    try {
      const res = await auth.api<{ data: PhotoStatus }>('id', '/api/v1/me/photo')
      revoke(approvedUrl.value); revoke(pendingUrl.value)
      approvedUrl.value = res.data.approved ? await blob('approved') : null
      pendingUrl.value = res.data.pending ? await blob('pending') : null
      status.value = res.data
    } catch {
      status.value = EMPTY // bukan akun siswa / gagal: jangan mengulang terus
    }
  }

  /** Perkecil di perangkat (foto kamera bisa 8 MB+); server tetap memeriksa dan memotong ke rasio 3:4. */
  async function shrink(file: File, maxSide = 1600): Promise<Blob> {
    let bmp: ImageBitmap
    try { bmp = await createImageBitmap(file) } catch { throw new Error('Format foto tidak didukung. Gunakan JPG atau PNG.') }
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height))
    const c = document.createElement('canvas')
    c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale)
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
    return await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Gagal memproses foto.'))), 'image/jpeg', 0.88))
  }

  async function upload(file: File) {
    busy.value = true
    try {
      const body = new FormData()
      body.append('photo', await shrink(file), 'foto.jpg')
      await auth.api('id', '/api/v1/me/photo', { method: 'POST', body })
      await load(true)
    } catch (e: any) {
      const s = e?.status ?? e?.response?.status
      if (e instanceof Error && !s) throw e
      if (s === 403) throw new Error('Fitur foto belum aktif untuk sesi ini. Keluar lalu masuk lagi.')
      if (s === 429) throw new Error('Terlalu sering mengunggah. Coba lagi dalam beberapa menit.')
      if (s === 422) throw new Error(e?.data?.message || e?.data?.errors?.photo?.[0] || 'Foto tidak dapat diterima.')
      throw new Error('Gagal mengunggah foto. Coba lagi.')
    } finally {
      busy.value = false
    }
  }

  return { status, approvedUrl, pendingUrl, busy, load, upload }
}
