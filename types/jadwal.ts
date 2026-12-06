export interface JadwalItem {
  type: 'lesson' | 'break'
  label?: string
  start: string
  end: string
  jam_from?: number
  jam_to?: number
  subject?: string | null
  subject_short?: string | null
  classes?: string[]
  teacher?: string | null
}
export interface JadwalData {
  role: 'teacher' | 'student'
  today: string
  today_iso: number
  semester: { name: string; year: string | null } | null
  class: string | null
  holiday: string | null
  events: { title: string; type: string; holiday: boolean }[]
  days: { iso: number; label: string; items: JadwalItem[] }[]
}
