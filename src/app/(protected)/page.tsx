import { Suspense } from "react";
import type { Metadata } from "next";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { PageSkeleton } from "@/components/ui/Skeletons";
import { getDashboardBundle } from "@/lib/data";

export const metadata: Metadata = {
  title: "Dashboard",
};

async function DashboardContent() {
  const bundle = await getDashboardBundle();

  return (
    <DashboardClient
      transactions={bundle.transactions}
      subjects={bundle.subjects}
      serviceTypes={bundle.serviceTypes}
      subjectStats={bundle.subjectStats}
      settings={bundle.settings}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
