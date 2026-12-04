import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";
import { getOptionalOwner } from "@/lib/auth";
import { getSupabaseConfig } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Login",
};

async function LoginContent() {
  const owner = await getOptionalOwner();
  if (owner) {
    redirect("/");
  }

  const { isConfigured } = getSupabaseConfig();
  return <LoginForm isConfigured={isConfigured} />;
}

export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#F7F8FA] px-4 py-10">
      <Suspense
        fallback={
          <div className="w-full max-w-[420px] rounded-xl border border-[#E5E7EB] bg-white p-6 h-80 animate-pulse" />
        }
      >
        <LoginContent />
      </Suspense>
    </main>
  );
}
