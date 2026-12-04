export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

  const isConfigured =
    url.length > 0 &&
    anonKey.length > 0 &&
    !url.includes("your-project-ref") &&
    !anonKey.includes("your-supabase-anon-key");

  return {
    url,
    anonKey,
    isConfigured,
  };
}

export function getAllowedOwnerEmail(): string | null {
  const raw = process.env.ALLOWED_OWNER_EMAIL?.trim() ?? "";
  return raw.length > 0 ? raw.toLowerCase() : null;
}
