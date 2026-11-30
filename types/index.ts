export type BillStatus = 'lunas' | 'sebagian' | 'belum' | 'tidak_ada_tagihan'

export interface Amounts { bill: number; discount: number; paid: number; remaining: number }
export interface StudentRef { id: string; nisn: string | null; name: string; class: string | null }
export interface Category extends Amounts { code: string; label: string; status: BillStatus }

export interface StudentBills {
  student: StudentRef
  academic_year: { code: string; name: string } | null
  status: BillStatus
  categories: Category[]
  total: Amounts
  last_paid_at?: string | null
  as_of?: string
}

export interface ClassBills {
  class: { id: string; name: string }
  academic_year: { code: string; name: string }
  students: { student: StudentRef; status: BillStatus; total: Amounts; owed?: { label: string; remaining: number }[]; last_paid_at?: string | null }[]
}

export interface Me {
  id: number
  name: string
  type: 'student' | 'teacher' | 'staff' | 'gate'
  scopes: string[]
  student: StudentRef | null
  teacher: { id: string; name: string } | null
  classrooms: { id: string; name: string }[]
}

export interface Tokens { access: string; refresh: string; expiresAt: number }

export interface PaymentItem { label: string; amount: number }
export interface PaymentRow {
  ref: string
  receipt_no: string | null
  paid_at: string | null
  method: string
  method_label: string
  amount: number
  status: 'sah' | 'menunggu' | 'ditolak'
  reason?: string | null
  academic_year: string | null
  items: PaymentItem[]
}

export interface Brand { name: string; address: string; logo: string | null; color: string | null }

export interface Guardian { relation: string; name: string | null; occupation: string | null; whatsapp: string | null }
export interface Profile {
  uuid: string
  full_name: string
  nisn: string | null
  nis: string | null
  gender: string | null
  birth_place: string | null
  birth_date: string | null
  address: string | null
  phone: string | null
  entry_year: number | null
  status: string | null
  class: string | null
  major: string | null
  academic_year?: string | null
  homeroom?: string | null
  guardians: Guardian[]
}

export interface PhotoStatus {
  approved: boolean
  approved_at?: string | null
  pending: boolean
  pending_at?: string | null
  rejected: { reason: string | null; at: string | null } | null
}

export interface CardData {
  eligible: boolean
  reason: 'no_photo' | null
  student: {
    full_name: string
    nisn: string | null
    nis: string | null
    birth_place: string | null
    birth_date: string | null
    class: string | null
    major: string | null
    entry_year: number | null
  }
  school: { name: string; short_name: string | null; address: string; phone: string | null }
  valid_until: string | null
  template: { front: boolean; back: boolean; text_color: string; version: number | null }
}

export interface CorrectionField { key: string; label: string; kind: 'text' | 'date' | 'gender' | 'phone'; current: string | null }
export interface CorrectionRow {
  id: number; field: string; label: string; current: string | null; proposed: string
  status: 'pending' | 'approved' | 'rejected'; reject_reason: string | null; created_at: string | null; reviewed_at: string | null
}

export interface Announcement {
  id: number
  title: string
  body: string
  pinned: boolean
  published_at: string | null
  attachment: { name: string } | null
}

export interface RosterContact { phone: string; source: 'ayah' | 'ibu' | 'wali' | 'siswa'; name: string | null }
export interface RosterGuardian { relation: string; name: string | null; occupation: string | null; phone: string | null; primary: boolean }
export interface RosterStudent {
  id: string; name: string; nisn: string | null; nis: string | null; gender: string | null
  birth_place: string | null; birth_date: string | null; address: string | null; entry_year: number | string | null; phone: string | null
  guardians: RosterGuardian[]; contact: RosterContact | null
}
export interface TeacherProfile { name: string; nip: string | null; nuptk: string | null; email: string | null; phone: string | null; gender: string | null; birth_place: string | null; birth_date: string | null; employment_status: string | null; additional_duty: string | null }
export interface ClassDash {
  class: { id: number | string; name: string }; total: number; male: number; female: number; parent_numbers: number
  today: { present: number; late: number; absent: string[] }
  week: { date: string; present: number; rate: number }[]
}
export interface Roster { class: { id: number | string; name: string }; students: RosterStudent[] }
