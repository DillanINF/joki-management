const IDR_FORMATTER = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const NUMBER_FORMATTER = new Intl.NumberFormat("id-ID");

const DATE_LONG_FORMATTER = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const DATE_SHORT_FORMATTER = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

export function formatIDR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return IDR_FORMATTER.format(Math.round(safe));
}

export function formatCompactIDR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (Math.abs(safe) >= 1_000_000_000) {
    return `Rp${(safe / 1_000_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (Math.abs(safe) >= 1_000_000) {
    return `Rp${(safe / 1_000_000).toFixed(1).replace(/\.0$/, "")}jt`;
  }
  if (Math.abs(safe) >= 1_000) {
    return `Rp${(safe / 1_000).toFixed(0)}rb`;
  }
  return `Rp${Math.round(safe)}`;
}

export function formatNumber(value: number): string {
  return NUMBER_FORMATTER.format(Number.isFinite(value) ? value : 0);
}

/**
 * Formats an ISO YYYY-MM-DD date safely without timezone day-shift.
 */
export function formatDateShort(isoDate: string): string {
  if (!isoDate) return "-";
  const datePart = isoDate.slice(0, 10);
  const [y, m, d] = datePart.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  return DATE_SHORT_FORMATTER.format(new Date(y, m - 1, d));
}

export function formatDateLong(date: Date): string {
  return DATE_LONG_FORMATTER.format(date);
}

export function toLocalDateISO(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getTimeBasedGreeting(hour: number): string {
  if (hour >= 4 && hour < 11) return "Selamat pagi";
  if (hour >= 11 && hour < 15) return "Selamat siang";
  if (hour >= 15 && hour < 18) return "Selamat sore";
  return "Selamat malam";
}
