export interface UlasanPeriod { id: number; title: string; opens_on: string; closes_on: string; status: 'soon' | 'open' | 'closed' }
export interface UlasanTeacher { subject_id: number; subject: string; teacher_id: string; teacher: string; done: boolean }
export interface UlasanForm { open: boolean; period?: UlasanPeriod; questions?: { id: number; text: string }[]; teachers?: UlasanTeacher[] }
export interface UlasanResult {
  teacher: { id: string; name: string }; period: UlasanPeriod; n: number; min: number; enough: boolean
  avg: number | null; dist: Record<string, number> | null
  questions: { id: number; text: string; avg: number }[]
  groups: { class: string; subject: string; n: number; avg: number | null }[]
  comments: string[]
}
export interface UlasanRow { teacher_id: string; teacher: string; n: number; expected: number; avg: number | null }
export interface UlasanOverview { periods: UlasanPeriod[]; period?: UlasanPeriod; min: number; done: number; expected: number; rows: UlasanRow[] }
