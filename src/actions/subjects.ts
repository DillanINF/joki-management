"use server";

import { revalidatePath } from "next/cache";
import { requireOwnerForAction } from "@/lib/auth";
import { subjectSchema } from "@/lib/validators";
import type { ActionResult, Subject } from "@/types/database";

function revalidateAllSubjectPaths(id?: string) {
  revalidatePath("/", "layout");
  revalidatePath("/mata-kuliah");
  revalidatePath("/transaksi");
  revalidatePath("/laporan");
  if (id) {
    revalidatePath(`/mata-kuliah/${id}`);
  }
}

export async function createSubjectAction(
  input: unknown
): Promise<ActionResult<Subject>> {
  const auth = await requireOwnerForAction();
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = subjectSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Input mata kuliah tidak valid",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { data, error } = await auth.supabase
    .from("subjects")
    .insert({
      code: parsed.data.code,
      name: parsed.data.name,
      user_id: auth.owner.id,
    })
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      return {
        success: false,
        error: `Kode mata kuliah "${parsed.data.code}" sudah terdaftar.`,
      };
    }
    return {
      success: false,
      error: `Gagal menambahkan mata kuliah: ${error.message}`,
    };
  }

  revalidateAllSubjectPaths(data.id);
  return {
    success: true,
    data: data as Subject,
    message: "Mata kuliah berhasil ditambahkan.",
  };
}

export async function updateSubjectAction(
  id: string,
  input: unknown
): Promise<ActionResult<Subject>> {
  const auth = await requireOwnerForAction();
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = subjectSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Input mata kuliah tidak valid",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { data, error } = await auth.supabase
    .from("subjects")
    .update({
      code: parsed.data.code,
      name: parsed.data.name,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      return {
        success: false,
        error: `Kode mata kuliah "${parsed.data.code}" sudah digunakan mata kuliah lain.`,
      };
    }
    return {
      success: false,
      error: `Gagal memperbarui mata kuliah: ${error.message}`,
    };
  }

  revalidateAllSubjectPaths(id);
  return {
    success: true,
    data: data as Subject,
    message: "Mata kuliah berhasil diperbarui.",
  };
}

export async function toggleArchiveSubjectAction(
  id: string,
  isArchived: boolean
): Promise<ActionResult<Subject>> {
  const auth = await requireOwnerForAction();
  if (!auth.ok) return { success: false, error: auth.error };

  const { data, error } = await auth.supabase
    .from("subjects")
    .update({ is_archived: isArchived })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return {
      success: false,
      error: `Gagal mengubah status arsip mata kuliah: ${error.message}`,
    };
  }

  revalidateAllSubjectPaths(id);
  return {
    success: true,
    data: data as Subject,
    message: isArchived
      ? "Mata kuliah diarsipkan. Transaksi historis tetap tersimpan."
      : "Mata kuliah diaktifkan kembali.",
  };
}

export async function deleteSubjectAction(
  id: string
): Promise<ActionResult<{ id: string }>> {
  const auth = await requireOwnerForAction();
  if (!auth.ok) return { success: false, error: auth.error };

  // Check if historical transactions exist so we preserve financial history
  const { count, error: countError } = await auth.supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .eq("subject_id", id);

  if (countError) {
    return {
      success: false,
      error: `Gagal memeriksa riwayat transaksi: ${countError.message}`,
    };
  }

  if ((count ?? 0) > 0) {
    return {
      success: false,
      error: `Mata kuliah ini memiliki ${count} transaksi historis. Arsipkan mata kuliah agar data keuangan tetap terjaga.`,
    };
  }

  const { error } = await auth.supabase.from("subjects").delete().eq("id", id);

  if (error) {
    return {
      success: false,
      error: `Gagal menghapus mata kuliah: ${error.message}`,
    };
  }

  revalidateAllSubjectPaths();
  return {
    success: true,
    data: { id },
    message: "Mata kuliah berhasil dihapus.",
  };
}
