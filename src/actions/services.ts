"use server";

import { revalidatePath } from "next/cache";
import { requireOwnerForAction } from "@/lib/auth";
import { serviceTypeSchema } from "@/lib/validators";
import type { ActionResult, ServiceType } from "@/types/database";

function revalidateAllServicePaths() {
  revalidatePath("/", "layout");
  revalidatePath("/jenis-layanan");
  revalidatePath("/transaksi");
  revalidatePath("/laporan");
}

export async function createServiceTypeAction(
  input: unknown
): Promise<ActionResult<ServiceType>> {
  const auth = await requireOwnerForAction();
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = serviceTypeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Input jenis layanan tidak valid",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { data, error } = await auth.supabase
    .from("service_types")
    .insert({
      name: parsed.data.name,
      description: parsed.data.description,
      user_id: auth.owner.id,
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      return {
        success: false,
        error: `Jenis layanan "${parsed.data.name}" sudah ada.`,
      };
    }
    return {
      success: false,
      error: `Gagal menambahkan jenis layanan: ${error.message}`,
    };
  }

  revalidateAllServicePaths();
  return {
    success: true,
    data: data as ServiceType,
    message: "Jenis layanan berhasil ditambahkan.",
  };
}

export async function updateServiceTypeAction(
  id: string,
  input: unknown
): Promise<ActionResult<ServiceType>> {
  const auth = await requireOwnerForAction();
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = serviceTypeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Input jenis layanan tidak valid",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { data, error } = await auth.supabase
    .from("service_types")
    .update({
      name: parsed.data.name,
      description: parsed.data.description,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      return {
        success: false,
        error: `Jenis layanan "${parsed.data.name}" sudah digunakan.`,
      };
    }
    return {
      success: false,
      error: `Gagal memperbarui jenis layanan: ${error.message}`,
    };
  }

  revalidateAllServicePaths();
  return {
    success: true,
    data: data as ServiceType,
    message: "Jenis layanan berhasil diperbarui.",
  };
}

export async function toggleArchiveServiceTypeAction(
  id: string,
  isArchived: boolean
): Promise<ActionResult<ServiceType>> {
  const auth = await requireOwnerForAction();
  if (!auth.ok) return { success: false, error: auth.error };

  const { data, error } = await auth.supabase
    .from("service_types")
    .update({ is_archived: isArchived })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return {
      success: false,
      error: `Gagal mengubah status arsip layanan: ${error.message}`,
    };
  }

  revalidateAllServicePaths();
  return {
    success: true,
    data: data as ServiceType,
    message: isArchived
      ? "Jenis layanan diarsipkan. Transaksi historis tetap terjaga."
      : "Jenis layanan diaktifkan kembali.",
  };
}

export async function deleteServiceTypeAction(
  id: string
): Promise<ActionResult<{ id: string }>> {
  const auth = await requireOwnerForAction();
  if (!auth.ok) return { success: false, error: auth.error };

  const { count, error: countError } = await auth.supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .eq("service_type_id", id);

  if (countError) {
    return {
      success: false,
      error: `Gagal memeriksa penggunaan layanan: ${countError.message}`,
    };
  }

  if ((count ?? 0) > 0) {
    return {
      success: false,
      error: `Layanan ini digunakan di ${count} transaksi historis. Arsipkan layanan agar data historis tidak hilang.`,
    };
  }

  const { error } = await auth.supabase
    .from("service_types")
    .delete()
    .eq("id", id);

  if (error) {
    return {
      success: false,
      error: `Gagal menghapus jenis layanan: ${error.message}`,
    };
  }

  revalidateAllServicePaths();
  return {
    success: true,
    data: { id },
    message: "Jenis layanan berhasil dihapus.",
  };
}
