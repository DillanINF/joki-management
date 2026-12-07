import { createClient } from "@/lib/supabase/server";
import { requireOwner } from "@/lib/auth";
import {
  computeServiceTypeStats,
  computeSubjectStats,
} from "@/lib/analytics";
import type {
  BusinessSettings,
  ServiceType,
  ServiceTypeWithStats,
  Subject,
  SubjectWithStats,
  TransactionWithRelations,
} from "@/types/database";

function normalizeTransaction(row: Record<string, unknown>): TransactionWithRelations {
  const rawSubject = row.subject as Record<string, unknown> | null;
  const rawService = row.service_type as Record<string, unknown> | null;

  return {
    id: String(row.id),
    transaction_number: String(row.transaction_number ?? ""),
    subject_id: String(row.subject_id),
    service_type_id: String(row.service_type_id),
    transaction_date: String(row.transaction_date).slice(0, 10),
    description: String(row.description ?? ""),
    amount: Number(row.amount) || 0,
    work_status: row.work_status as TransactionWithRelations["work_status"],
    payment_status:
      row.payment_status as TransactionWithRelations["payment_status"],
    notes: row.notes ? String(row.notes) : "",
    user_id: String(row.user_id),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    subject: rawSubject
      ? {
          id: String(rawSubject.id),
          code: String(rawSubject.code),
          name: String(rawSubject.name),
          is_archived: Boolean(rawSubject.is_archived),
        }
      : null,
    service_type: rawService
      ? {
          id: String(rawService.id),
          name: String(rawService.name),
          is_archived: Boolean(rawService.is_archived),
        }
      : null,
  };
}

export async function getAllTransactions(): Promise<TransactionWithRelations[]> {
  await requireOwner();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("transactions")
    .select(
      `
      *,
      subject:subjects(id, code, name, is_archived),
      service_type:service_types(id, name, is_archived)
    `
    )
    .order("transaction_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Gagal memuat transaksi: ${error.message}`);
  }

  return (data ?? []).map((row) =>
    normalizeTransaction(row as Record<string, unknown>)
  );
}

export async function getAllSubjects(): Promise<Subject[]> {
  await requireOwner();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("subjects")
    .select("*")
    .order("is_archived", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    throw new Error(`Gagal memuat mata kuliah: ${error.message}`);
  }

  return (data ?? []) as Subject[];
}

export async function getAllServiceTypes(): Promise<ServiceType[]> {
  await requireOwner();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("service_types")
    .select("*")
    .order("is_archived", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    throw new Error(`Gagal memuat jenis layanan: ${error.message}`);
  }

  return (data ?? []) as ServiceType[];
}

export async function getBusinessSettings(): Promise<BusinessSettings> {
  const owner = await requireOwner();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("business_settings")
    .select("*")
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(`Gagal memuat pengaturan bisnis: ${error.message}`);
  }

  if (data) {
    return data as BusinessSettings;
  }

  return {
    id: "",
    owner_name: owner.email.split("@")[0] || "Pemilik Bisnis",
    business_name: "KDM JOKI",
    business_tagline: "Personal Academic Service & Revenue Management",
    contact_email: owner.email,
    contact_phone: "",
    default_notes: "",
    user_id: owner.id,
    profile_picture_url: null,
    updated_at: new Date().toISOString(),
  };
}

export async function getDashboardBundle() {
  const [transactions, subjects, serviceTypes, settings] = await Promise.all([
    getAllTransactions(),
    getAllSubjects(),
    getAllServiceTypes(),
    getBusinessSettings(),
  ]);

  const subjectStats = computeSubjectStats(subjects, transactions);
  const serviceStats = computeServiceTypeStats(serviceTypes, transactions);

  return {
    transactions,
    subjects,
    serviceTypes,
    subjectStats,
    serviceStats,
    settings,
  };
}

export async function getSubjectsPageData(): Promise<SubjectWithStats[]> {
  const [subjects, transactions] = await Promise.all([
    getAllSubjects(),
    getAllTransactions(),
  ]);
  return computeSubjectStats(subjects, transactions);
}

export async function getSubjectDetailData(subjectId: string): Promise<{
  subject: SubjectWithStats | null;
  transactions: TransactionWithRelations[];
  allSubjects: Subject[];
  allServiceTypes: ServiceType[];
}> {
  await requireOwner();
  const supabase = await createClient();

  const [subjectRes, trxRes, allSubjects, allServiceTypes] = await Promise.all([
    supabase.from("subjects").select("*").eq("id", subjectId).maybeSingle(),
    supabase
      .from("transactions")
      .select(
        `
        *,
        subject:subjects(id, code, name, is_archived),
        service_type:service_types(id, name, is_archived)
      `
      )
      .eq("subject_id", subjectId)
      .order("transaction_date", { ascending: false })
      .order("created_at", { ascending: false }),
    getAllSubjects(),
    getAllServiceTypes(),
  ]);

  if (subjectRes.error) {
    throw new Error(`Gagal memuat detail mata kuliah: ${subjectRes.error.message}`);
  }
  if (trxRes.error) {
    throw new Error(`Gagal memuat transaksi mata kuliah: ${trxRes.error.message}`);
  }

  if (!subjectRes.data) {
    return {
      subject: null,
      transactions: [],
      allSubjects,
      allServiceTypes,
    };
  }

  const subject = subjectRes.data as Subject;
  const transactions = (trxRes.data ?? []).map((row) =>
    normalizeTransaction(row as Record<string, unknown>)
  );

  const [subjectWithStats] = computeSubjectStats([subject], transactions);

  return {
    subject: subjectWithStats,
    transactions,
    allSubjects,
    allServiceTypes,
  };
}

export async function getServicesPageData(): Promise<ServiceTypeWithStats[]> {
  const [serviceTypes, transactions] = await Promise.all([
    getAllServiceTypes(),
    getAllTransactions(),
  ]);
  return computeServiceTypeStats(serviceTypes, transactions);
}
