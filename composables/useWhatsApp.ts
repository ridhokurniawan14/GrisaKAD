interface Contact { phone: string; source: 'ayah' | 'ibu' | 'wali' | 'siswa'; name: string | null; nisn: string | null }

/** Ubah di sini bila rekening berganti. */
const PAY_INFO = 'Transfer rekening BRI: 000701030197504 a.n. SMK PGRI 1 Giri Banyuwangi'

/** Kontak WA untuk wali kelas: orang tua lebih dulu, bila tidak ada nomor → siswa sendiri. */
export function useWhatsApp() {
  const auth = useAuth()
  const contacts = useState<Record<string, Contact>>('wa.contacts', () => ({}))
  const loaded = useState<boolean>('wa.loaded', () => false)

  async function load() {
    if (loaded.value) return
    try {
      contacts.value = (await auth.api<{ data: Record<string, Contact> }>('id', '/api/v1/me/contacts')).data ?? {}
      loaded.value = true
    } catch { /* tombol WA nonaktif bila gagal */ }
  }

  /** Muat ulang daftar kontak (dipanggil setelah wali kelas mengubah nomor orang tua). */
  async function reload() { loaded.value = false; await load() }

  const find = (id: string, nisn?: string | null): Contact | null => {
    const all = contacts.value
    if (all[id]) return all[id]
    if (nisn) return Object.values(all).find((c) => c.nisn === nisn) ?? null
    return null
  }

  /** Pesan tagihan: rincian yang masih kurang + cara masuk GrisaKAD (username NISN) agar orang tua bisa cek sendiri. */
  function link(c: Contact | null, student: { name: string; class?: string | null; nisn?: string | null }, remaining: number, owed: { label: string; remaining: number }[] = [], lastPaid: string | null = null): string | null {
    if (!c) return null
    const school = useBrand().brand.value?.name || 'sekolah'
    const first = c.source === 'siswa' ? student.name : `Bapak/Ibu wali dari ${student.name}`
    const cls = student.class ? ` (kelas ${student.class})` : ''
    let msg: string
    if (remaining > 0) {
      const last = lastPaid ? new Date(lastPaid).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : null
      const lines = owed.length ? '\n\nSisa per kategori:\n' + owed.map((o) => `- ${o.label}: ${rp(o.remaining)}`).join('\n') : ''
      const login = student.nisn
        ? `\n\nTagihan dan riwayat pembayaran bisa dicek sendiri di GrisaKAD:\n${window.location.origin}\nUsername: ${student.nisn}\nKata sandi: tanggal lahir siswa (ddmmyyyy), kecuali sudah diganti. Bila sudah diganti, silakan tanyakan langsung kepada ananda yang bersangkutan.`
        : ''
      const walas = useAuth().me.value?.teacher?.name || '.....'
      msg = `Assalamu'alaikum, ${first}${cls}. Kami dari wali kelas ${school} menginformasikan bahwa masih terdapat sisa tagihan sekolah sebesar ${rp(remaining)}.${lines}\n\nPembayaran terakhir: ${last ?? 'belum ada pembayaran tercatat'}.${login}\n\nPembayaran bisa dilakukan secara tunai di sekolah atau melalui ${PAY_INFO}. Konfirmasi pembayaran bisa langsung kepada kami sebagai wali kelas (${walas}).\n\nSemoga rezeki Bapak/Ibu selalu lancar dan hidup selalu dipermudah. Aamiin. Terima kasih.`
    } else {
      msg = `Assalamu'alaikum, ${first}${cls}. Kami dari wali kelas ${school}. Terima kasih.`
    }
    return `https://wa.me/${c.phone}?text=${encodeURIComponent(msg)}`
  }

  const label = (c: Contact | null) => !c ? 'Tidak ada nomor' : c.source === 'siswa' ? 'WA siswa' : `WA ${c.source}`

  return { load, reload, find, link, label }
}