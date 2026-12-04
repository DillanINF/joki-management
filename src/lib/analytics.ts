import type {
  ServiceType,
  ServiceTypeWithStats,
  Subject,
  SubjectWithStats,
  TransactionWithRelations,
} from "@/types/database";
import { toLocalDateISO } from "@/lib/format";

export interface DashboardSummary {
  totalRevenue: number;
  paidRevenue: number;
  unpaidRevenue: number;
  totalOrders: number;
  activeOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  averageRevenue: number;
}

export interface ChartPoint {
  key: string;
  label: string;
  fullLabel: string;
  totalRevenue: number;
  paidRevenue: number;
  unpaidRevenue: number;
  count: number;
}

export type ChartRange = "7d" | "30d" | "12m";

export type ReportPeriod = "today" | "week" | "month" | "year" | "custom";

export function calculateSummary(
  transactions: TransactionWithRelations[]
): DashboardSummary {
  let paidRevenue = 0;
  let unpaidRevenue = 0;
  let activeOrders = 0;
  let completedOrders = 0;
  let cancelledOrders = 0;

  for (const trx of transactions) {
    const amount = Number(trx.amount) || 0;
    if (trx.work_status === "dibatalkan") {
      cancelledOrders += 1;
      continue;
    }

    activeOrders += 1;
    if (trx.work_status === "selesai") {
      completedOrders += 1;
    }
    if (trx.payment_status === "sudah_dibayar") {
      paidRevenue += amount;
    } else {
      unpaidRevenue += amount;
    }
  }

  const totalRevenue = paidRevenue + unpaidRevenue;
  const averageRevenue = activeOrders > 0 ? Math.round(totalRevenue / activeOrders) : 0;

  return {
    totalRevenue,
    paidRevenue,
    unpaidRevenue,
    totalOrders: transactions.length,
    activeOrders,
    completedOrders,
    cancelledOrders,
    averageRevenue,
  };
}

export function buildRevenueSeries(
  transactions: TransactionWithRelations[],
  range: ChartRange,
  now: Date
): ChartPoint[] {
  const active = transactions.filter((t) => t.work_status !== "dibatalkan");

  if (range === "7d" || range === "30d") {
    const days = range === "7d" ? 7 : 30;
    const points: ChartPoint[] = [];
    const map = new Map<string, ChartPoint>();

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const iso = toLocalDateISO(d);
      const shortLabel = d.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: days === 7 ? "short" : "numeric",
      });
      const fullLabel = d.toLocaleDateString("id-ID", {
        weekday: "short",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
      const pt: ChartPoint = {
        key: iso,
        label: shortLabel,
        fullLabel,
        totalRevenue: 0,
        paidRevenue: 0,
        unpaidRevenue: 0,
        count: 0,
      };
      points.push(pt);
      map.set(iso, pt);
    }

    for (const trx of active) {
      const key = trx.transaction_date.slice(0, 10);
      const bucket = map.get(key);
      if (!bucket) continue;
      const amt = Number(trx.amount) || 0;
      bucket.totalRevenue += amt;
      bucket.count += 1;
      if (trx.payment_status === "sudah_dibayar") {
        bucket.paidRevenue += amt;
      } else {
        bucket.unpaidRevenue += amt;
      }
    }

    return points;
  }

  // 12 months
  const points: ChartPoint[] = [];
  const map = new Map<string, ChartPoint>();

  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const shortLabel = d.toLocaleDateString("id-ID", {
      month: "short",
      year: "2-digit",
    });
    const fullLabel = d.toLocaleDateString("id-ID", {
      month: "long",
      year: "numeric",
    });
    const pt: ChartPoint = {
      key,
      label: shortLabel,
      fullLabel,
      totalRevenue: 0,
      paidRevenue: 0,
      unpaidRevenue: 0,
      count: 0,
    };
    points.push(pt);
    map.set(key, pt);
  }

  for (const trx of active) {
    const key = trx.transaction_date.slice(0, 7);
    const bucket = map.get(key);
    if (!bucket) continue;
    const amt = Number(trx.amount) || 0;
    bucket.totalRevenue += amt;
    bucket.count += 1;
    if (trx.payment_status === "sudah_dibayar") {
      bucket.paidRevenue += amt;
    } else {
      bucket.unpaidRevenue += amt;
    }
  }

  return points;
}

export function buildDailySeriesForRange(
  transactions: TransactionWithRelations[],
  startDate: string,
  endDate: string
): ChartPoint[] {
  const active = transactions.filter((t) => t.work_status !== "dibatalkan");
  const bucketMap = new Map<string, ChartPoint>();

  for (const trx of active) {
    const dateKey = trx.transaction_date.slice(0, 10);
    if (startDate && dateKey < startDate) continue;
    if (endDate && dateKey > endDate) continue;

    let pt = bucketMap.get(dateKey);
    if (!pt) {
      const [y, m, d] = dateKey.split("-").map(Number);
      const dateObj = new Date(y, (m || 1) - 1, d || 1);
      pt = {
        key: dateKey,
        label: dateObj.toLocaleDateString("id-ID", {
          day: "2-digit",
          month: "short",
        }),
        fullLabel: dateObj.toLocaleDateString("id-ID", {
          weekday: "short",
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
        totalRevenue: 0,
        paidRevenue: 0,
        unpaidRevenue: 0,
        count: 0,
      };
      bucketMap.set(dateKey, pt);
    }

    const amt = Number(trx.amount) || 0;
    pt.totalRevenue += amt;
    pt.count += 1;
    if (trx.payment_status === "sudah_dibayar") {
      pt.paidRevenue += amt;
    } else {
      pt.unpaidRevenue += amt;
    }
  }

  return Array.from(bucketMap.values()).sort((a, b) =>
    a.key.localeCompare(b.key)
  );
}

export function buildMonthlySeriesForTransactions(
  transactions: TransactionWithRelations[]
): ChartPoint[] {
  const active = transactions.filter((t) => t.work_status !== "dibatalkan");
  const bucketMap = new Map<string, ChartPoint>();

  for (const trx of active) {
    const monthKey = trx.transaction_date.slice(0, 7);
    let pt = bucketMap.get(monthKey);
    if (!pt) {
      const [y, m] = monthKey.split("-").map(Number);
      const dateObj = new Date(y, (m || 1) - 1, 1);
      pt = {
        key: monthKey,
        label: dateObj.toLocaleDateString("id-ID", {
          month: "short",
          year: "2-digit",
        }),
        fullLabel: dateObj.toLocaleDateString("id-ID", {
          month: "long",
          year: "numeric",
        }),
        totalRevenue: 0,
        paidRevenue: 0,
        unpaidRevenue: 0,
        count: 0,
      };
      bucketMap.set(monthKey, pt);
    }

    const amt = Number(trx.amount) || 0;
    pt.totalRevenue += amt;
    pt.count += 1;
    if (trx.payment_status === "sudah_dibayar") {
      pt.paidRevenue += amt;
    } else {
      pt.unpaidRevenue += amt;
    }
  }

  return Array.from(bucketMap.values()).sort((a, b) =>
    a.key.localeCompare(b.key)
  );
}

export function computeSubjectStats(
  subjects: Subject[],
  transactions: TransactionWithRelations[]
): SubjectWithStats[] {
  const statsMap = new Map<
    string,
    {
      transaction_count: number;
      completed_count: number;
      total_revenue: number;
      paid_revenue: number;
      unpaid_revenue: number;
    }
  >();

  for (const trx of transactions) {
    const current = statsMap.get(trx.subject_id) ?? {
      transaction_count: 0,
      completed_count: 0,
      total_revenue: 0,
      paid_revenue: 0,
      unpaid_revenue: 0,
    };

    current.transaction_count += 1;
    if (trx.work_status !== "dibatalkan") {
      const amt = Number(trx.amount) || 0;
      current.total_revenue += amt;
      if (trx.work_status === "selesai") {
        current.completed_count += 1;
      }
      if (trx.payment_status === "sudah_dibayar") {
        current.paid_revenue += amt;
      } else {
        current.unpaid_revenue += amt;
      }
    }

    statsMap.set(trx.subject_id, current);
  }

  return subjects.map((subject) => {
    const s = statsMap.get(subject.id) ?? {
      transaction_count: 0,
      completed_count: 0,
      total_revenue: 0,
      paid_revenue: 0,
      unpaid_revenue: 0,
    };
    return {
      ...subject,
      ...s,
    };
  });
}

export function computeServiceTypeStats(
  services: ServiceType[],
  transactions: TransactionWithRelations[]
): ServiceTypeWithStats[] {
  const statsMap = new Map<
    string,
    {
      usage_count: number;
      completed_count: number;
      total_revenue: number;
      paid_revenue: number;
      unpaid_revenue: number;
    }
  >();

  for (const trx of transactions) {
    const current = statsMap.get(trx.service_type_id) ?? {
      usage_count: 0,
      completed_count: 0,
      total_revenue: 0,
      paid_revenue: 0,
      unpaid_revenue: 0,
    };

    current.usage_count += 1;
    if (trx.work_status !== "dibatalkan") {
      const amt = Number(trx.amount) || 0;
      current.total_revenue += amt;
      if (trx.work_status === "selesai") {
        current.completed_count += 1;
      }
      if (trx.payment_status === "sudah_dibayar") {
        current.paid_revenue += amt;
      } else {
        current.unpaid_revenue += amt;
      }
    }

    statsMap.set(trx.service_type_id, current);
  }

  return services.map((service) => {
    const s = statsMap.get(service.id) ?? {
      usage_count: 0,
      completed_count: 0,
      total_revenue: 0,
      paid_revenue: 0,
      unpaid_revenue: 0,
    };
    return {
      ...service,
      ...s,
    };
  });
}

export function getPeriodDateRange(
  period: ReportPeriod,
  customStart: string | undefined,
  customEnd: string | undefined,
  now: Date
): { startDate: string; endDate: string; label: string } {
  const todayISO = toLocalDateISO(now);

  if (period === "today") {
    return { startDate: todayISO, endDate: todayISO, label: "Hari Ini" };
  }

  if (period === "week") {
    const day = now.getDay(); // 0 = Sun, 1 = Mon
    const diffToMonday = day === 0 ? 6 : day - 1;
    const monday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - diffToMonday
    );
    return {
      startDate: toLocalDateISO(monday),
      endDate: todayISO,
      label: "Minggu Ini",
    };
  }

  if (period === "month") {
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    return {
      startDate: toLocalDateISO(firstOfMonth),
      endDate: todayISO,
      label: "Bulan Ini",
    };
  }

  if (period === "year") {
    const firstOfYear = new Date(now.getFullYear(), 0, 1);
    return {
      startDate: toLocalDateISO(firstOfYear),
      endDate: todayISO,
      label: "Tahun Ini",
    };
  }

  return {
    startDate: customStart || "",
    endDate: customEnd || "",
    label: "Rentang Kustom",
  };
}
