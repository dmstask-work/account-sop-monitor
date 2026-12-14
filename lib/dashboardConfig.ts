import type { DateRange } from "./types";

export const SHEET_URL = process.env.NEXT_PUBLIC_SHEET_CSV_URL;

export const TARGET_STORAGE_KEY = "sop-dashboard-target";
export const SALES_TARGETS_KEY = "sop-dashboard-sales-targets";
export const DATE_RANGE_STORAGE_KEY = "sop-dashboard-date-range";

export const DEFAULT_GLOBAL_TARGET = 320000000;

export const DEFAULT_SALES_TARGETS: Record<string, number> = {
  "MS DHEA": 60000000,
  GDC: 50000000,
  "MS NUR": 25000000,
  "MS KEKE": 25000000,
  "MS AYU": 35000000,
  "MS SHINTA": 35000000,
  "MS ARINA": 35000000,
  "MS YUYUN": 35000000,
  "MS PRILLY": 0,
  B2B: 0,
};

/** Format a Date as YYYY-MM-DD. */
export function fmtDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

/** Build a month-to-date range: 1st of current month → today. */
export function currentMonthToDate(): DateRange {
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), 1);
  return { start: fmtDate(start), end: fmtDate(today) };
}

/** Format a YYYY-MM-DD string into a readable Indonesian date (e.g. 1 Des 2026). */
export function formatReadableDate(iso: string): string {
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return iso;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

/** Format a DateRange into a concise label. */
export function formatDateRangeLabel(range: DateRange | null): string {
  if (!range) return "Semua Periode";
  return `${formatReadableDate(range.start)} — ${formatReadableDate(range.end)}`;
}

export function loadStoredDateRange(): DateRange | null | undefined {
  try {
    const raw = localStorage.getItem(DATE_RANGE_STORAGE_KEY);
    if (raw === null) return undefined;
    if (raw === "ALL") return null;
    const parsed = JSON.parse(raw) as DateRange;
    if (parsed && parsed.start && parsed.end) return parsed;
  } catch {
    // ignore
  }
  return undefined;
}

export function saveStoredDateRange(range: DateRange | null): void {
  try {
    localStorage.setItem(
      DATE_RANGE_STORAGE_KEY,
      range ? JSON.stringify(range) : "ALL"
    );
  } catch {
    // ignore
  }
}

export function loadStoredTargets(): {
  target: number;
  salesTargets: Record<string, number>;
} {
  let target = DEFAULT_GLOBAL_TARGET;
  let salesTargets = DEFAULT_SALES_TARGETS;
  try {
    const t = localStorage.getItem(TARGET_STORAGE_KEY);
    if (t !== null) target = Number(t) || 0;
    const st = localStorage.getItem(SALES_TARGETS_KEY);
    if (st !== null) salesTargets = JSON.parse(st);
  } catch {
    // ignore
  }
  return { target, salesTargets };
}

export function saveStoredTargets(
  globalTarget: number,
  salesTargets?: Record<string, number>
): void {
  try {
    localStorage.setItem(TARGET_STORAGE_KEY, String(globalTarget));
    if (salesTargets) {
      localStorage.setItem(SALES_TARGETS_KEY, JSON.stringify(salesTargets));
    }
  } catch {
    // ignore
  }
}
