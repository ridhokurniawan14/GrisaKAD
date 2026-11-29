// Pembatasan halaman per jenis akun. Data tetap dijaga server; ini hanya memastikan halaman yang bukan haknya tidak tampil.
const RULES: [RegExp, string[]][] = [
  [/^\/(absen|kartu|tagihan|riwayat|biodata|foto|perbaikan)(\/|$)/, ['student']],
  [/^\/(guru|kelas|tagihan-kelas|siswa|absensi)(\/|$)/, ['teacher']],
  [/^\/(pemindai|laporan)(\/|$)/, ['staff', 'gate']],
  [/^\/pengumuman(\/|$)/, ['student', 'teacher']],
]

export default defineNuxtRouteMiddleware((to) => {
  if (import.meta.server) return
  const type = useAuth().me.value?.type
  if (!type) return
  const rule = RULES.find(([re]) => re.test(to.path))
  if (rule && !rule[1].includes(type)) {
    return showError({ statusCode: 403, statusMessage: 'Tidak punya izin' })
  }
})
