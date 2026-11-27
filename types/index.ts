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
  as_of?: string
}

export interface ClassBills {
  class: { id: string; name: string }
  academic_year: { code: string; name: string }
  students: { student: StudentRef; status: BillStatus; total: Amounts }[]
}

export interface Me {
  id: number
  name: string
  type: 'student' | 'teacher' | 'staff'
  scopes: string[]
  student: StudentRef | null
  teacher: { id: string; name: string } | null
  classrooms: { id: string; name: string }[]
}

export interface Tokens { access: string; refresh: string; expiresAt: number }

export interface PaymentItem { label: string; amount: number }
export interface PaymentRow {
  receipt_no: string | null
  paid_at: string | null
  method: string
  method_label: string
  amount: number
  status: 'sah' | 'menunggu'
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
