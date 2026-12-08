export interface LpCategory { id: number; name: string }
export interface LpStudent { uuid: string; name: string; class: string | null }
export interface LpMine { ticket: string; category: string; incident_date: string; status: string; reply_to_reporter: string | null }
export interface LpHomeroom { ticket: string; category: string; incident_date: string; status: string; homeroom_note: string | null; student: string; class: string; role: string }
export interface LpRow { uuid: string; ticket: string; category: string; date: string; status: string; severity: string | null; anonymous: boolean; students: string[]; students_total: number }
export interface LpInbox { data: LpRow[]; meta: { page: number; pages: number; total: number; size: number }; counts: Record<string, number>; can_handle: boolean }
export interface LpDetail {
  uuid: string; ticket: string; category: string; date: string; place: string | null; description: string; status: string; severity: string | null
  anonymous: boolean; reporter: { name: string; type: string; class: string | null } | null; reply_to_reporter: string | null; homeroom_note: string | null; notify_homeroom: boolean
  handler: string | null; created_at: string; students: { name: string; class: string | null; role: string }[]; files: { id: number; name: string; size: number }[]
  notes: { kind: string; body: string; by: string | null; created_at: string }[]; can_handle: boolean
}
export const LP_STATUS: Record<string, { label: string; cls: string }> = {
  baru: { label: 'Baru', cls: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300' },
  diterima: { label: 'Diterima', cls: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300' },
  diproses: { label: 'Diproses', cls: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' },
  selesai: { label: 'Selesai', cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' },
  ditolak: { label: 'Ditolak', cls: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300' },
}
