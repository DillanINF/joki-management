import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SubjectDetailClient } from "@/components/subjects/SubjectDetailClient";
import { PageSkeleton } from "@/components/ui/Skeletons";
import { getSubjectDetailData } from "@/lib/data";

export const metadata: Metadata = {
  title: "Detail Mata Kuliah",
};

async function SubjectDetailContent({
  params,
}: {
  params: PageProps<"/mata-kuliah/[id]">["params"];
}) {
  const { id } = await params;
  const data = await getSubjectDetailData(id);

  if (!data.subject) {
    notFound();
  }

  return (
    <SubjectDetailClient
      subject={data.subject}
      transactions={data.transactions}
      allSubjects={data.allSubjects}
      allServiceTypes={data.allServiceTypes}
    />
  );
}

export default function SubjectDetailPage({
  params,
}: PageProps<"/mata-kuliah/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SubjectDetailContent params={params} />
    </Suspense>
  );
}
