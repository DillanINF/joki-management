import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAllowedOwnerEmail, getSupabaseConfig } from "@/lib/supabase/env";

export interface AuthenticatedOwner {
  id: string;
  email: string;
}

export async function getOptionalOwner(): Promise<AuthenticatedOwner | null> {
  const { isConfigured } = getSupabaseConfig();
  if (!isConfigured) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user || !user.email) {
    return null;
  }

  const allowedEmail = getAllowedOwnerEmail();
  if (allowedEmail && user.email.toLowerCase() !== allowedEmail) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
  };
}

/**
 * Server-side authorization guard for Server Components and Server Actions.
 * Redirects to /login when called in a page, or throws when called in an action if needed.
 */
export async function requireOwner(): Promise<AuthenticatedOwner> {
  const { isConfigured } = getSupabaseConfig();
  if (!isConfigured) {
    redirect("/login?setup=required");
  }

  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user || !user.email) {
    redirect("/login");
  }

  const allowedEmail = getAllowedOwnerEmail();
  if (allowedEmail && user.email.toLowerCase() !== allowedEmail) {
    redirect("/login?error=unauthorized_owner");
  }

  return {
    id: user.id,
    email: user.email,
  };
}

/**
 * Guard specifically for Server Actions so unauthenticated calls fail cleanly
 * with an ActionResult error rather than throwing a redirect exception if invoked via fetch.
 */
export async function requireOwnerForAction(): Promise<
  | { ok: true; owner: AuthenticatedOwner; supabase: Awaited<ReturnType<typeof createClient>> }
  | { ok: false; error: string }
> {
  const { isConfigured } = getSupabaseConfig();
  if (!isConfigured) {
    return {
      ok: false,
      error: "Konfigurasi Supabase belum diatur. Periksa environment variables.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user || !user.email) {
    return {
      ok: false,
      error: "Sesi Anda telah berakhir. Silakan login kembali.",
    };
  }

  const allowedEmail = getAllowedOwnerEmail();
  if (allowedEmail && user.email.toLowerCase() !== allowedEmail) {
    return {
      ok: false,
      error: "Akun ini tidak memiliki izin akses pemilik.",
    };
  }

  return {
    ok: true,
    owner: { id: user.id, email: user.email },
    supabase,
  };
}
