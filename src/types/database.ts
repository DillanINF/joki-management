export type WorkStatus =
  | "menunggu"
  | "sedang_dikerjakan"
  | "selesai"
  | "dibatalkan";

export type PaymentStatus = "belum_dibayar" | "sudah_dibayar";

export interface Subject {
  id: string;
  code: string;
  name: string;
  is_archived: boolean;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface SubjectWithStats extends Subject {
  transaction_count: number;
  completed_count: number;
  total_revenue: number;
  paid_revenue: number;
  unpaid_revenue: number;
}

export interface ServiceType {
  id: string;
  name: string;
  description: string | null;
  is_archived: boolean;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface ServiceTypeWithStats extends ServiceType {
  usage_count: number;
  completed_count: number;
  total_revenue: number;
  paid_revenue: number;
  unpaid_revenue: number;
}

export interface Transaction {
  id: string;
  transaction_number: string;
  subject_id: string;
  service_type_id: string;
  transaction_date: string;
  description: string;
  amount: number;
  work_status: WorkStatus;
  payment_status: PaymentStatus;
  notes: string | null;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface TransactionRelationSubject {
  id: string;
  code: string;
  name: string;
  is_archived: boolean;
}

export interface TransactionRelationServiceType {
  id: string;
  name: string;
  is_archived: boolean;
}

export interface TransactionWithRelations extends Transaction {
  subject: TransactionRelationSubject | null;
  service_type: TransactionRelationServiceType | null;
}

export interface BusinessSettings {
  id: string;
  owner_name: string;
  business_name: string;
  business_tagline: string;
  contact_email: string | null;
  contact_phone: string | null;
  default_notes: string | null;
  profile_picture_url: string | null;
  user_id: string;
  updated_at: string;
}

export type ActionResult<T = undefined> =
  | { success: true; data: T; message?: string }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };
