import { Suspense } from "react";
import type { Metadata } from "next";
import { TransactionsClient } from "@/components/transactions/TransactionsClient";
import { PageSkeleton } from "@/components/ui/Skeletons";
import {
  getAllServiceTypes,
  getAllSubjects,
  getAllTransactions,
  getBusinessSettings,
} from "@/lib/data";

export const metadata: Metadata = {
  title: "Transaksi Joki",
};

async function TransaksiContent() {
  const [transactions, subjects, serviceTypes, settings] = await Promise.all([
    getAllTransactions(),
    getAllSubjects(),
    getAllServiceTypes(),
    getBusinessSettings(),
  ]);

  return (
    <TransactionsClient
      transactions={transactions}
      subjects={subjects}
      serviceTypes={serviceTypes}
      defaultNotes={settings.default_notes ?? ""}
    />
  );
}

export default function TransaksiPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TransaksiContent />
    </Suspense>
  );
}
