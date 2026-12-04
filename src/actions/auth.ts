"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getAllowedOwnerEmail, getSupabaseConfig } from "@/lib/supabase/env";
import {
  forgotPasswordSchema,
  loginSchema,
  updatePasswordSchema,
} from "@/lib/validators";
import type { ActionResult } from "@/types/database";

export async function signInAction(
  input: unknown
): Promise<ActionResult<{ redirectTo: string }>> {
  const { isConfigured } = getSupabaseConfig();
  if (!isConfigured) {
    return {
      success: false,
      error:
        "Supabase belum dikonfigurasi. Tambahkan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    };
  }

  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Data login tidak valid",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { email, password } = parsed.data;
  const allowedEmail = getAllowedOwnerEmail();
  if (allowedEmail && email.toLowerCase() !== allowedEmail) {
    return {
      success: false,
      error: "Email ini tidak terdaftar sebagai pemilik dashboard.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    return {
      success: false,
      error:
        error?.message === "Invalid login credentials"
          ? "Email atau password salah."
          : error?.message ?? "Gagal masuk ke akun.",
    };
  }

  if (
    allowedEmail &&
    data.user.email?.toLowerCase() !== allowedEmail
  ) {
    await supabase.auth.signOut();
    return {
      success: false,
      error: "Akun ini tidak memiliki izin akses pemilik.",
    };
  }

  revalidatePath("/", "layout");
  return {
    success: true,
    data: { redirectTo: "/" },
    message: "Berhasil login.",
  };
}

export async function signOutAction(): Promise<void> {
  const { isConfigured } = getSupabaseConfig();
  if (isConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/login");
}

export async function requestPasswordResetAction(
  input: unknown
): Promise<ActionResult<null>> {
  const { isConfigured } = getSupabaseConfig();
  if (!isConfigured) {
    return {
      success: false,
      error: "Supabase belum dikonfigurasi.",
    };
  }

  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Email tidak valid",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const allowedEmail = getAllowedOwnerEmail();
  if (allowedEmail && parsed.data.email.toLowerCase() !== allowedEmail) {
    return {
      success: false,
      error: "Email ini tidak terdaftar sebagai pemilik sistem.",
    };
  }

  const headerStore = await headers();
  const origin =
    headerStore.get("origin") ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "http://localhost:3000";

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(
    parsed.data.email,
    {
      redirectTo: `${origin}/auth/callback?next=/reset-password`,
    }
  );

  if (error) {
    return {
      success: false,
      error: `Gagal mengirim email reset password: ${error.message}`,
    };
  }

  return {
    success: true,
    data: null,
    message:
      "Tautan reset password telah dikirim ke email Anda jika akun terdaftar.",
  };
}

export async function updatePasswordAction(
  input: unknown
): Promise<ActionResult<null>> {
  const { isConfigured } = getSupabaseConfig();
  if (!isConfigured) {
    return {
      success: false,
      error: "Supabase belum dikonfigurasi.",
    };
  }

  const parsed = updatePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Password tidak valid",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      success: false,
      error: "Sesi reset password tidak valid atau telah kedaluwarsa.",
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return {
      success: false,
      error: `Gagal memperbarui password: ${error.message}`,
    };
  }

  return {
    success: true,
    data: null,
    message: "Password berhasil diperbarui.",
  };
}
