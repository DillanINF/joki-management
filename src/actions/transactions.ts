"use server";

import { revalidatePath } from "next/cache";
import { requireOwnerForAction } from "@/lib/auth";
import { transactionSchema } from "@/lib/validators";
import type {
  ActionResult,
  PaymentStatus,
  TransactionWithRelations,
  WorkStatus,
} from "@/types/database";

function revalidateAllTransactionPaths(subjectId?: string) {
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/transaksi");
  revalidatePath("/mata-kuliah");
  revalidatePath("/jenis-layanan");
  revalidatePath("/laporan");
  if (subjectId) {
    revalidatePath(`/mata-kuliah/${subjectId}`);
  }
}

export async function createTransactionAction(
  input: unknown
): Promise<ActionResult<TransactionWithRelations>> {
  const auth = await requireOwnerForAction();
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Data transaksi tidak valid",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { data, error } = await auth.supabase
    .from("transactions")
    .insert({
      transaction_number: "",
      subject_id: parsed.data.subject_id,
      service_type_id: parsed.data.service_type_id,
      transaction_date: parsed.data.transaction_date,
      description: parsed.data.description,
      amount: parsed.data.amount,
      work_status: parsed.data.work_status,
      payment_status: parsed.data.payment_status,
      notes: parsed.data.notes ?? "",
      user_id: auth.owner.id,
    })
    .select(
      `
      *,
      subject:subjects(id, code, name, is_archived),
      service_type:service_types(id, name, is_archived)
    `
    )
    .single();

  if (error) {
    return {
      success: false,
      error: `Gagal menyimpan transaksi: ${error.message}`,
    };
  }

  revalidateAllTransactionPaths(parsed.data.subject_id);
  return {
    success: true,
    data: {
      ...(data as TransactionWithRelations),
      amount: Number(data.amount) || 0,
    },
    message: "Transaksi berhasil ditambahkan.",
  };
}

export async function updateTransactionAction(
  id: string,
  input: unknown
): Promise<ActionResult<TransactionWithRelations>> {
  const auth = await requireOwnerForAction();
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Data transaksi tidak valid",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { data, error } = await auth.supabase
    .from("transactions")
    .update({
      subject_id: parsed.data.subject_id,
      service_type_id: parsed.data.service_type_id,
      transaction_date: parsed.data.transaction_date,
      description: parsed.data.description,
      amount: parsed.data.amount,
      work_status: parsed.data.work_status,
      payment_status: parsed.data.payment_status,
      notes: parsed.data.notes ?? "",
    })
    .eq("id", id)
    .select(
      `
      *,
      subject:subjects(id, code, name, is_archived),
      service_type:service_types(id, name, is_archived)
    `
    )
    .single();

  if (error) {
    return {
      success: false,
      error: `Gagal memperbarui transaksi: ${error.message}`,
    };
  }

  revalidateAllTransactionPaths(parsed.data.subject_id);
  return {
    success: true,
    data: {
      ...(data as TransactionWithRelations),
      amount: Number(data.amount) || 0,
    },
    message: "Transaksi berhasil diperbarui.",
  };
}

export async function quickUpdateTransactionStatusAction(
  id: string,
  updates: { work_status?: WorkStatus; payment_status?: PaymentStatus }
): Promise<ActionResult<TransactionWithRelations>> {
  const auth = await requireOwnerForAction();
  if (!auth.ok) return { success: false, error: auth.error };

  const payload: Record<string, string> = {};
  if (updates.work_status) {
    payload.work_status = updates.work_status;
  }
  if (updates.payment_status) {
    payload.payment_status = updates.payment_status;
  }

  if (Object.keys(payload).length === 0) {
    return { success: false, error: "Tidak ada perubahan status yang dikirim." };
  }

  const { data, error } = await auth.supabase
    .from("transactions")
    .update(payload)
    .eq("id", id)
    .select(
      `
      *,
      subject:subjects(id, code, name, is_archived),
      service_type:service_types(id, name, is_archived)
    `
    )
    .single();

  if (error) {
    return {
      success: false,
      error: `Gagal mengubah status transaksi: ${error.message}`,
    };
  }

  revalidateAllTransactionPaths(data.subject_id);
  return {
    success: true,
    data: {
      ...(data as TransactionWithRelations),
      amount: Number(data.amount) || 0,
    },
    message: "Status transaksi diperbarui.",
  };
}

export async function deleteTransactionAction(
  id: string
): Promise<ActionResult<{ id: string }>> {
  const auth = await requireOwnerForAction();
  if (!auth.ok) return { success: false, error: auth.error };

  const { data: existing } = await auth.supabase
    .from("transactions")
    .select("subject_id")
    .eq("id", id)
    .maybeSingle();

  const { error } = await auth.supabase
    .from("transactions")
    .delete()
    .eq("id", id);

  if (error) {
    return {
      success: false,
      error: `Gagal menghapus transaksi: ${error.message}`,
    };
  }

  revalidateAllTransactionPaths(existing?.subject_id);
  return {
    success: true,
    data: { id },
    message: "Transaksi berhasil dihapus.",
  };
}
