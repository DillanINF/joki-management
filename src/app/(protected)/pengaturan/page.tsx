import { Suspense } from "react";
import type { Metadata } from "next";
import { SettingsClient } from "@/components/settings/SettingsClient";
import { PageSkeleton } from "@/components/ui/Skeletons";
import { requireOwner } from "@/lib/auth";
import {
  getAllServiceTypes,
  getAllSubjects,
  getBusinessSettings,
} from "@/lib/data";

export const metadata: Metadata = {
  title: "Pengaturan",
};

async function PengaturanContent() {
  const [owner, settings, subjects, services] = await Promise.all([
    requireOwner(),
    getBusinessSettings(),
    getAllSubjects(),
    getAllServiceTypes(),
  ]);

  return (
    <SettingsClient
      ownerEmail={owner.email}
      settings={settings}
      subjectsCount={subjects.length}
      servicesCount={services.length}
    />
  );
}

export default function PengaturanPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PengaturanContent />
    </Suspense>
  );
}
