export interface JurnalAbsence { uuid: string | null; status: 'sakit' | 'izin' | 'alpa'; note: string | null }
export interface JurnalBlock {
  classroom_id: number
  class: string | null
  subject_id: number
  subject: string | null
  subject_short: string | null
  jam_from: number
  jam_to: number
  start: string
  end: string
  journal: { id: number; topic: string; notes: string | null; absences: JurnalAbsence[] } | null
}
export interface JurnalStudent { uuid: string; name: string; nisn: string; gate: 'sakit' | 'izin' | 'alpa' | null }
export interface JurnalData {
  date: string
  min_date: string
  holiday: string | null
  blocks: JurnalBlock[]
  rosters: Record<string, JurnalStudent[]>
}
export interface JurnalHistory { id: number; date: string; class: string | null; subject: string | null; jam: string; topic: string; absent: number }
