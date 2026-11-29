interface Contact { phone: string; source: 'ayah' | 'ibu' | 'wali' | 'siswa'; name: string | null; nisn: string | null }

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

  const find = (id: string, nisn?: string | null): Contact | null => {
    const all = contacts.value
    if (all[id]) return all[id]
    if (nisn) return Object.values(all).find((c) => c.nisn === nisn) ?? null
    return null
  }

  /** Pesan tagihan: rincian yang masih kurang + cara masuk GrisaKAD (username NISN) agar orang tua bisa cek sendiri. */
  function link(c: Contact | null, student: { name: string; class?: string | null; nisn?: string | null }, remaining: number, owed: { label: string; remaining: number }[] = []): string | null {
    if (!c) return null
    const school = useBrand().brand.value?.name || 'sekolah'
    const first = c.source === 'siswa' ? student.name : `Bapak/Ibu wali dari ${student.name}`
    const cls = student.class ? ` (kelas ${student.class})` : ''
    let msg: string
    if (remaining > 0) {
      const lines = owed.length ? '\n\nRincian yang masih kurang:\n' + owed.map((o) => `- ${o.label}: ${rp(o.remaining)}`).join('\n') : ''
      const login = student.nisn
        ? `\n\nTagihan dan riwayat pembayaran bisa dicek sendiri di GrisaKAD:\n${window.location.origin}\nUsername: ${student.nisn}\nKata sandi: tanggal lahir siswa (ddmmyyyy), kecuali sudah diganti.`
        : ''
      msg = `Assalamu'alaikum, ${first}${cls}. Kami dari wali kelas ${school} menginformasikan bahwa masih terdapat sisa tagihan sekolah sebesar ${rp(remaining)}.${lines}${login}\n\nMohon kesediaannya untuk menyelesaikannya. Terima kasih.`
    } else {
      msg = `Assalamu'alaikum, ${first}${cls}. Kami dari wali kelas ${school}. Terima kasih.`
    }
    return `https://wa.me/${c.phone}?text=${encodeURIComponent(msg)}`
  }

  const label = (c: Contact | null) => !c ? 'Tidak ada nomor' : c.source === 'siswa' ? 'WA siswa' : `WA ${c.source}`

  return { load, find, link, label }
}
