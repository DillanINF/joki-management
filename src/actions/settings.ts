"use server";

import { revalidatePath } from "next/cache";
import { requireOwnerForAction } from "@/lib/auth";
import { INITIAL_SERVICES_SEED, INITIAL_SUBJECTS_SEED } from "@/lib/constants";
import { businessSettingsSchema } from "@/lib/validators";
import { createClient } from "@/lib/supabase/server";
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
    user_id: auth.owner.id,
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
      INITIAL_SUBJECTS_SEED.map((s) => ({ code: s.code, name: s.name, user_id: auth.owner.id })),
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
        user_id: auth.owner.id,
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

export async function uploadProfilePictureAction(
  formData: FormData
): Promise<ActionResult<{ url: string }>> {
  const auth = await requireOwnerForAction();
  if (!auth.ok) return { success: false, error: auth.error };

  const file = formData.get("file") as File;
  if (!file) {
    return { success: false, error: "Tidak ada file yang dipilih" };
  }

  // Validate file type
  if (!file.type.startsWith("image/")) {
    return { success: false, error: "File harus berupa gambar" };
  }

  // Validate file size (max 2MB)
  if (file.size > 2 * 1024 * 1024) {
    return { success: false, error: "Ukuran file maksimal 2MB" };
  }

  const supabase = await createClient();
  const fileExt = file.name.split(".").pop();
  const fileName = `${auth.owner.id}-${Date.now()}.${fileExt}`;
  const filePath = `profile-pictures/${fileName}`;

  // Upload to Supabase Storage
  const { data: uploadData, error: uploadError } = await supabase.storage
    .from("profile-pictures")
    .upload(filePath, file, {
      upsert: true,
    });

  if (uploadError) {
    return {
      success: false,
      error: `Gagal mengupload gambar: ${uploadError.message}`,
    };
  }

  // Get public URL
  const { data: publicUrlData } = supabase.storage
    .from("profile-pictures")
    .getPublicUrl(filePath);

  const publicUrl = publicUrlData.publicUrl;

  // Update business_settings with new profile picture URL
  const { error: updateError } = await auth.supabase
    .from("business_settings")
    .update({ profile_picture_url: publicUrl })
    .eq("user_id", auth.owner.id);

  if (updateError) {
    return {
      success: false,
      error: `Gagal menyimpan URL gambar: ${updateError.message}`,
    };
  }

  revalidatePath("/", "layout");
  revalidatePath("/pengaturan");

  return {
    success: true,
    data: { url: publicUrl },
    message: "Foto profil berhasil diperbarui",
  };
}
