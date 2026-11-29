import type { Announcement } from '~/types'

const KEY = 'grisakad.ann.read'

const readIds = (): number[] => {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] }
}

/** Pengumuman dan penanda "belum dibaca" (disimpan di perangkat ini saja). */
export const useAnnouncements = () => {
  const auth = useAuth()
  const read = useState<number[]>('ann.read', () => [])
  onMounted(() => { read.value = readIds() })

  const fetchAll = async () => (await auth.api<{ data: Announcement[] }>('id', '/api/v1/me/announcements')).data

  const isUnread = (a: Announcement) => !read.value.includes(a.id)

  function markRead(list: Announcement[]) {
    const merged = Array.from(new Set([...read.value, ...list.map((a) => a.id)])).slice(-300)
    read.value = merged
    try { localStorage.setItem(KEY, JSON.stringify(merged)) } catch { /* abaikan */ }
  }

  async function open(a: Announcement) {
    const b = await auth.api<Blob>('id', `/api/v1/me/announcements/${a.id}/attachment`, { responseType: 'blob' })
    const url = URL.createObjectURL(b)
    const w = window.open(url, '_blank')
    if (!w) { const l = document.createElement('a'); l.href = url; l.download = a.attachment?.name ?? 'lampiran'; l.click() }
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }

  return { fetchAll, isUnread, markRead, open }
}
