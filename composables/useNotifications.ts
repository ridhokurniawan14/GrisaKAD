import type { PaymentRow } from '~/types'

const SEEN = 'grisakad.pay.seen'
const LIST = 'grisakad.notif.items'
type Seen = Record<string, Record<string, string>>

export interface Notice { key: string; tone: 'ok' | 'warn' | 'bad'; title: string; body: string; at: number; read: boolean }

const jget = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) || '') as T } catch { return d } }
const jset = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* abaikan */ } }

/**
 * Pemberitahuan pembayaran siswa. Perubahan dibandingkan dengan keadaan terakhir yang sudah dicatat di perangkat ini,
 * lalu disimpan sebagai daftar (maks. 20) agar bisa dibuka lagi dari lonceng. Kunjungan pertama hanya mencatat keadaan awal.
 */
export const useNotifications = () => {
  const auth = useAuth()
  const route = useRoute()
  const items = useState<Notice[]>('notif.items', () => [])
  const rows = useState<PaymentRow[]>('notif.rows', () => [])
  const owner = useState<string>('notif.owner', () => '')
  let timer: ReturnType<typeof setInterval> | null = null
  let stopMe: (() => void) | null = null

  const uid = () => String((auth.me.value as any)?.id ?? (auth.me.value as any)?.student?.nisn ?? auth.me.value?.name ?? '')
  const snapshot = (list: PaymentRow[]) => Object.fromEntries(list.map((p) => [p.ref, p.status]))
  const saveItems = () => { const all = jget<Record<string, Notice[]>>(LIST, {}); all[uid()] = items.value.slice(0, 20); jset(LIST, all) }
  const markSeen = (list: PaymentRow[]) => { const all = jget<Seen>(SEEN, {}); all[uid()] = snapshot(list); jset(SEEN, all) }

  const notices = computed(() => items.value.filter((n) => !n.read).slice(0, 5)) // belum dibaca
  const unread = computed(() => items.value.filter((n) => !n.read).length)

  function loadItems() {
    if (owner.value === uid()) return
    owner.value = uid()
    items.value = jget<Record<string, Notice[]>>(LIST, {})[uid()] ?? []
  }

  function evaluate(list: PaymentRow[]) {
    const seen = jget<Seen>(SEEN, {})[uid()]
    if (!seen) { markSeen(list); return }

    const fresh: Notice[] = []
    for (const p of list) {
      const prev = seen[p.ref]
      if (prev === p.status) continue
      const cats = p.items.map((i) => i.label).join(', ')
      const key = `${p.ref}:${p.status}`
      if (items.value.some((n) => n.key === key)) continue
      const base = { key, at: Date.now(), read: false }

      if (p.status === 'sah') fresh.push({ ...base, tone: 'ok', title: prev === 'menunggu' ? 'Transfer sudah diverifikasi' : 'Pembayaran diterima', body: `${rp(p.amount)}${cats ? ` untuk ${cats}` : ''}${p.receipt_no ? ` · ${p.receipt_no}` : ''}` })
      else if (p.status === 'menunggu') fresh.push({ ...base, tone: 'warn', title: 'Pembayaran dicatat', body: `${rp(p.amount)} menunggu verifikasi bendahara.` })
      else if (p.status === 'ditolak') fresh.push({ ...base, tone: 'bad', title: 'Pembayaran ditolak', body: `${rp(p.amount)}${p.reason ? ` — ${p.reason}` : ''}. Hubungi bendahara.` })
    }

    if (fresh.length) {
      items.value = [...fresh, ...items.value].slice(0, 20)
      saveItems()
    }
    markSeen(list) // sudah dicatat ke daftar, jangan dihitung dua kali
  }

  /** Pengingat pembayaran dari bendahara: masuk daftar lonceng sekali per jendela tampil. */
  async function remind() {
    try {
      const r = (await auth.api<{ data: { key: string; title: string; message: string } | null }>('pay', '/api/v1/me/reminder')).data
      if (!r || items.value.some((n) => n.key === r.key)) return
      items.value = [{ key: r.key, tone: 'warn' as const, title: r.title, body: r.message, at: Date.now(), read: false }, ...items.value].slice(0, 20)
      saveItems()
    } catch { /* diam */ }
  }

  function markAllRead() {
    if (!unread.value) return
    items.value = items.value.map((n) => ({ ...n, read: true }))
    saveItems()
  }

  async function check() {
    if (auth.me.value?.type !== 'student') return
    loadItems()
    try {
      const list = (await auth.api<{ data: PaymentRow[] }>('pay', '/api/v1/me/payments')).data ?? []
      rows.value = list
      evaluate(list)
      await remind()
      if (route.path === '/tagihan') markAllRead() // sedang melihat riwayat = sudah dibaca
    } catch { /* diam: coba lagi pada pemeriksaan berikutnya */ }
  }

  const onVisible = () => { if (document.visibilityState === 'visible') check() }

  function start() {
    check()
    stopMe = watch(() => auth.me.value?.type, () => check())
    document.addEventListener('visibilitychange', onVisible)
    timer = setInterval(() => { if (document.visibilityState === 'visible') check() }, 60_000)
  }

  function stop() {
    document.removeEventListener('visibilitychange', onVisible)
    stopMe?.()
    if (timer) clearInterval(timer)
    timer = null
  }

  watch(() => route.path, (p) => { if (p === '/tagihan') markAllRead() })

  return { items, notices, unread, start, stop, markAllRead, check }
}
