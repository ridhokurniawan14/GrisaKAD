import type { PaymentRow } from '~/types'

const KEY = 'grisakad.pay.seen'
type Seen = Record<string, Record<string, string>>

const read = (): Seen => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch { return {} } }
const write = (s: Seen) => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* abaikan */ } }

export interface Notice { key: string; tone: 'ok' | 'warn' | 'bad'; title: string; body: string }

/**
 * Pemberitahuan pembayaran untuk siswa: dibandingkan dengan keadaan terakhir yang sudah dilihat di perangkat ini.
 * Kunjungan pertama hanya mencatat keadaan awal (tidak membanjiri pemberitahuan lama).
 * Diperiksa saat aplikasi dibuka, saat kembali ke aplikasi, dan tiap menit selama terlihat.
 */
export const useNotifications = () => {
  const auth = useAuth()
  const route = useRoute()
  const notices = useState<Notice[]>('notif.list', () => [])
  const rows = useState<PaymentRow[]>('notif.rows', () => [])
  let timer: ReturnType<typeof setInterval> | null = null

  const uid = () => String(auth.me.value?.id ?? '')

  const snapshot = (list: PaymentRow[]) => Object.fromEntries(list.map((p) => [p.ref, p.status]))

  function markSeen(list: PaymentRow[]) {
    const all = read()
    all[uid()] = snapshot(list)
    write(all)
  }

  function evaluate(list: PaymentRow[]) {
    const seen = read()[uid()]

    if (!seen) { markSeen(list); notices.value = []; return }

    const out: Notice[] = []

    for (const p of list) {
      const prev = seen[p.ref]
      if (prev === p.status) continue
      const cats = p.items.map((i) => i.label).join(', ')

      if (p.status === 'sah') {
        out.push({ key: p.ref, tone: 'ok', title: prev === 'menunggu' ? 'Transfer sudah diverifikasi' : 'Pembayaran diterima', body: `${rp(p.amount)}${cats ? ` untuk ${cats}` : ''}${p.receipt_no ? ` · ${p.receipt_no}` : ''}` })
      } else if (p.status === 'menunggu') {
        out.push({ key: p.ref, tone: 'warn', title: 'Pembayaran dicatat', body: `${rp(p.amount)} menunggu verifikasi bendahara.` })
      } else if (p.status === 'ditolak') {
        out.push({ key: p.ref, tone: 'bad', title: 'Pembayaran ditolak', body: `${rp(p.amount)}${p.reason ? ` — ${p.reason}` : ''}. Hubungi bendahara.` })
      }
    }

    notices.value = out.slice(0, 5)
  }

  async function check() {
    if (auth.me.value?.type !== 'student') return
    try {
      const list = (await auth.api<{ data: PaymentRow[] }>('pay', '/api/v1/me/payments')).data ?? []
      rows.value = list
      // Sedang membuka Riwayat = otomatis dianggap sudah dilihat.
      if (route.path === '/riwayat') { markSeen(list); notices.value = []; return }
      evaluate(list)
    } catch { /* diam: coba lagi pada pemeriksaan berikutnya */ }
  }

  function dismiss() { markSeen(rows.value); notices.value = [] }

  const onVisible = () => { if (document.visibilityState === 'visible') check() }

  function start() {
    check()
    document.addEventListener('visibilitychange', onVisible)
    timer = setInterval(() => { if (document.visibilityState === 'visible') check() }, 60_000)
  }

  function stop() {
    document.removeEventListener('visibilitychange', onVisible)
    if (timer) clearInterval(timer)
    timer = null
  }

  watch(() => route.path, (p) => { if (p === '/riwayat') dismiss() })

  return { notices, start, stop, dismiss, check }
}
