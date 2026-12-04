"use server";

import { revalidatePath } from "next/cache";
import { requireOwnerForAction } from "@/lib/auth";
import { INITIAL_SERVICES_SEED, INITIAL_SUBJECTS_SEED } from "@/lib/constants";
import { businessSettingsSchema } from "@/lib/validators";
import type { ActionResult, BusinessSettings } from "@/types/database";

export async function updateBusinessSettingsAction(
  input: unknown
): Promise<ActionResult<BusinessSettings>> {
  const auth = await requireOwnerForAction();
  if (!auth.ok) return { success: false, error: auth.error };

  const parsed = businessSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Pengaturan bisnis tidak valid",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { data: existing } = await auth.supabase
    .from("business_settings")
    .select("id")
    .limit(1)
    .maybeSingle();

  const payload = {
    owner_name: parsed.data.owner_name,
    business_name: parsed.data.business_name,
    business_tagline: parsed.data.business_tagline ?? "",
    contact_email: parsed.data.contact_email ?? "",
    contact_phone: parsed.data.contact_phone ?? "",
    default_notes: parsed.data.default_notes ?? "",
  };

  const query = existing?.id
    ? auth.supabase
        .from("business_settings")
        .update(payload)
        .eq("id", existing.id)
        .select("*")
        .single()
    : auth.supabase
        .from("business_settings")
        .insert(payload)
        .select("*")
        .single();

  const { data, error } = await query;

  if (error) {
    return {
      success: false,
      error: `Gagal menyimpan pengaturan: ${error.message}`,
    };
  }

  revalidatePath("/", "layout");
  revalidatePath("/pengaturan");

  return {
    success: true,
    data: data as BusinessSettings,
    message: "Pengaturan bisnis berhasil disimpan.",
  };
}

export async function seedInitialCatalogAction(): Promise<
  ActionResult<{ subjectsAdded: number; servicesAdded: number }>
> {
  const auth = await requireOwnerForAction();
  if (!auth.ok) return { success: false, error: auth.error };

  const { error: subjectError } = await auth.supabase
    .from("subjects")
    .upsert(
      INITIAL_SUBJECTS_SEED.map((s) => ({ code: s.code, name: s.name })),
      { onConflict: "code", ignoreDuplicates: true }
    );

  if (subjectError) {
    return {
      success: false,
      error: `Gagal memuat mata kuliah awal: ${subjectError.message}`,
    };
  }

  const { error: serviceError } = await auth.supabase
    .from("service_types")
    .upsert(
      INITIAL_SERVICES_SEED.map((s) => ({
        name: s.name,
        description: s.description,
      })),
      { onConflict: "name", ignoreDuplicates: true }
    );

  if (serviceError) {
    return {
      success: false,
      error: `Gagal memuat layanan awal: ${serviceError.message}`,
    };
  }

  revalidatePath("/", "layout");
  revalidatePath("/mata-kuliah");
  revalidatePath("/jenis-layanan");
  revalidatePath("/transaksi");

  return {
    success: true,
    data: {
      subjectsAdded: INITIAL_SUBJECTS_SEED.length,
      servicesAdded: INITIAL_SERVICES_SEED.length,
    },
    message: "Data awal mata kuliah dan jenis layanan berhasil disinkronkan.",
  };
}
