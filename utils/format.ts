const nf = new Intl.NumberFormat('id-ID')

export const rp = (n: number | null | undefined): string => 'Rp ' + nf.format(Math.round(Number(n ?? 0)))

export const jam = (iso?: string | null): string => {
  if (!iso) return ''
  const d = new Date(iso)
  return isNaN(d.getTime()) ? '' : d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
}

export const STATUS_LABEL: Record<string, string> = {
  lunas: 'Lunas',
  sebagian: 'Sebagian',
  belum: 'Belum bayar',
  tidak_ada_tagihan: 'Belum ada tagihan',
}

export const tanggal = (iso?: string | null): string => {
  if (!iso) return '-'
  const d = new Date(iso)
  return isNaN(d.getTime()) ? '-' : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
}

/** Tanggal "Y-m-d" tanpa pergeseran zona waktu. */
export const tanggalLahir = (ymd?: string | null): string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(ymd ?? '')
  if (!m) return '-'
  const bulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
  return `${Number(m[3])} ${bulan[Number(m[2]) - 1]} ${m[1]}`
}

/** Nama panggilan sederhana: kata pertama yang bukan inisial ("R. Fairuz Annafi" → "Fairuz"). */
export const namaDepan = (full?: string | null): string => {
  const words = (full ?? '').trim().split(/\s+/).filter(Boolean)
  const w = words.find((x) => x.replace('.', '').length > 2) ?? words[0] ?? ''
  return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
}

export const salamWaktu = (d = new Date()): string => {
  const h = d.getHours()
  return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'
}
