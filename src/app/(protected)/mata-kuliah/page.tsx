import { Suspense } from "react";
import type { Metadata } from "next";
import { SubjectsClient } from "@/components/subjects/SubjectsClient";
import { PageSkeleton } from "@/components/ui/Skeletons";
import { getSubjectsPageData } from "@/lib/data";

export const metadata: Metadata = {
  title: "Mata Kuliah",
};

async function MataKuliahContent() {
  const subjects = await getSubjectsPageData();
  return <SubjectsClient subjects={subjects} />;
}

export default function MataKuliahPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <MataKuliahContent />
    </Suspense>
  );
}
