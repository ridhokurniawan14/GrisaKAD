export interface PoinRow { inactive?: boolean; status_label?: string | null; uuid: string; name: string; class: string | null; total: number; level: string | null; needs_letter: boolean }
export interface PoinList { data: PoinRow[]; meta: { page: number; pages: number; total: number; size: number }; suggest_count: number }
export interface PoinRecord { uuid?: string; kind: 'pelanggaran' | 'prestasi'; type_name: string; points: number; occurred_on: string; note?: string | null; voided_at?: string | null; void_reason?: string | null; by?: string | null }
export interface PoinDetail {
  student: { uuid: string; name: string; nisn: string | null; class: string | null }
  role: 'view' | 'self' | 'wali'; can_manage: boolean; inactive?: boolean; total: number; level: string | null; needs_letter: boolean; suggested_level_id: number | null
  levels: { id: number; name: string; min_points: number }[]; records: PoinRecord[]
  letters: { uuid: string; level_name: string; number: string; issued_on: string; points_at_issue: number }[]
}
export interface PoinMeta { types: { id: number; name: string; kind: 'pelanggaran' | 'prestasi'; points: number }[]; levels: { id: number; name: string; min_points: number }[] }
export interface PoinMine { total: number; level: string | null; next: { name: string; min: number } | null; records: PoinRecord[]; letters: { level_name: string; issued_on: string }[] }
export interface PoinWaliRow { inactive?: boolean; status_label?: string | null; uuid: string; name: string; class: string; total: number; level: string | null; records: PoinRecord[] }