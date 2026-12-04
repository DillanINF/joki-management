import React, { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { PageSkeleton } from "@/components/ui/Skeletons";
import { requireOwner } from "@/lib/auth";
import { getBusinessSettings } from "@/lib/data";

function AppShellSkeleton() {
  return (
    <div className="min-h-screen flex bg-[#F7F8FA]">
      <div className="hidden lg:block w-64 shrink-0 border-r border-[#E5E7EB] bg-white" />
      <div className="flex-1 p-6 sm:p-8 max-w-7xl mx-auto">
        <PageSkeleton />
      </div>
    </div>
  );
}

async function AuthenticatedLayoutContent({
  children,
}: {
  children: React.ReactNode;
}) {
  const [owner, settings] = await Promise.all([
    requireOwner(),
    getBusinessSettings(),
  ]);

  return (
    <AppShell ownerEmail={owner.email} settings={settings}>
      {children}
    </AppShell>
  );
}

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<AppShellSkeleton />}>
      <AuthenticatedLayoutContent>{children}</AuthenticatedLayoutContent>
    </Suspense>
  );
}
