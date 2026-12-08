// Pembatasan halaman per jenis akun. Data tetap dijaga server; ini hanya memastikan halaman yang bukan haknya tidak tampil.
const RULES: [RegExp, string[]][] = [
  [/^\/(absen|kartu|tagihan|riwayat|biodata|foto|perbaikan)(\/|$)/, ['student']],
  [/^\/(guru|kelas|tagihan-kelas|siswa|absensi)(\/|$)/, ['teacher']],
  [/^\/laporan(\/|$)/, ['staff', 'gate']],
  [/^\/pengumuman(\/|$)/, ['student', 'teacher']],
]

export default defineNuxtRouteMiddleware((to) => {
  if (import.meta.server) return
  const me = useAuth().me.value
  const type = me?.type
  if (!type) return

  // Pemindai: petugas tetap, atau siswa/guru yang sedang ditugaskan piket (gate_duty dari /me).
  if (/^\/pemindai(\/|$)/.test(to.path)) {
    if (['staff', 'gate'].includes(type) || (me as any)?.gate_duty) return
    return showError({ statusCode: 403, statusMessage: 'Tidak punya izin' })
  }

  const rule = RULES.find(([re]) => re.test(to.path))
  if (rule && !rule[1].includes(type)) {
    return showError({ statusCode: 403, statusMessage: 'Tidak punya izin' })
  }
})
