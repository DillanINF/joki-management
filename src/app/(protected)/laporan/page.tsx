import { Suspense } from "react";
import type { Metadata } from "next";
import { ReportsClient } from "@/components/reports/ReportsClient";
import { PageSkeleton } from "@/components/ui/Skeletons";
import { getDashboardBundle } from "@/lib/data";

export const metadata: Metadata = {
  title: "Laporan Pendapatan",
};

async function LaporanContent() {
  const bundle = await getDashboardBundle();

  return (
    <ReportsClient
      businessName={bundle.settings.business_name}
      transactions={bundle.transactions}
      subjects={bundle.subjects}
      serviceTypes={bundle.serviceTypes}
    />
  );
}

export default function LaporanPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <LaporanContent />
    </Suspense>
  );
}
