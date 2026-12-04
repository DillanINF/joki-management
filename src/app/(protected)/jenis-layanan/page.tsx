import { Suspense } from "react";
import type { Metadata } from "next";
import { ServicesClient } from "@/components/services/ServicesClient";
import { PageSkeleton } from "@/components/ui/Skeletons";
import { getServicesPageData } from "@/lib/data";

export const metadata: Metadata = {
  title: "Jenis Layanan",
};

async function JenisLayananContent() {
  const services = await getServicesPageData();
  return <ServicesClient services={services} />;
}

export default function JenisLayananPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <JenisLayananContent />
    </Suspense>
  );
}
