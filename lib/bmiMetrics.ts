import { parseDate } from "./parse";
import type { DateRange, SalesRow } from "./types";

export interface TaProductRow {
  product: string;
  newSesi: number;
  newRev: number;
  maintSesi: number;
  maintRev: number;
  totalSesi: number;
  totalRev: number;
}

export interface BmiCategoryRow {
  keterangan: string;
  qty: number;
  revenue: number;
}

export interface BmiReportMetrics {
  actualRevenue: number;
  targetRevenue: number;
  progressPercent: number;
  remainingPercent: number;
  gapToTarget: number;
  taTotalRevenue: number;
  taTotalSessions: number;
  taNewSessions: number;
  taNewRevenue: number;
  taMaintSessions: number;
  taMaintRevenue: number;
  taProducts: TaProductRow[];
  peTotalRevenue: number;
  peTotalQty: number;
  peItems: BmiCategoryRow[];
  nonTaTotalRevenue: number;
  nonTaTotalQty: number;
  nonTaItems: BmiCategoryRow[];
  lastUpdated: string;
}

/** Canonical TA product order matching the BMI Google Sheet report. */
const TA_PRODUCT_ORDER: string[] = [
  "MHCU",
  "MHCU REMAJA",
  "PMK",
  "TPDK",
  "ADHD",
  "ADHD Komprehensif",
  "ADHD REMAJA",
  "ADHD Remaja Offline",
  "ADHD - Surabaya",
  "ADHD-Jakarta",
  "MHD",
  "MHD KOMPREHENSIF",
  "ASSESMENT ABK",
  "ASSESMENT SYMBIS/PRANIKAH",
  "ASSESMEN TITIK KONFLIK",
  "Assessment Psikologis Dewasa",
  "Autism Online Remaja/Dewasa Lengkap (Tes Grafis dan MCMI)",
  "Autism Online Remaja/Dewasa (Tanpa test grafis dan MCMI)",
  "GRAFOLOGI",
  "Studi Preparation Single",
  "KONSELING REGULER",
  "KONSELING KELUARGA",
  "KONSELING PASANGAN ONLINE",
];

function dateKey(row: SalesRow): string | null {
  const d = parseDate(row.tanggal);
  if (!d) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function inRange(row: SalesRow, range: DateRange | null): boolean {
  if (!range) return true;
  const key = dateKey(row);
  if (!key) return false;
  return key >= range.start && key <= range.end;
}

export function formatPercent2(value: number): string {
  return `${value.toFixed(2)}%`;
}

export function formatQty(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(value);
}

/**
 * Compute all metrics for the Report BMI view from raw SalesRow data.
 */
export function computeBmiMetrics(
  rows: SalesRow[],
  targetRevenue: number,
  dateRange: DateRange | null
): BmiReportMetrics {
  const rangeRows = rows.filter((r) => inRange(r, dateRange));

  const actualRevenue = rangeRows.reduce((sum, r) => sum + r.nominal, 0);
  const progressPercent =
    targetRevenue > 0 ? (actualRevenue / targetRevenue) * 100 : 0;
  const remainingPercent = Math.max(0, 100 - progressPercent);
  const gapToTarget = Math.max(0, targetRevenue - actualRevenue);

  // ── 1. TA OVERALL ───────────────────────────────────────────
  // Pre-seed canonical products (case-insensitive map)
  const canonicalLookup = new Map<string, string>();
  const taMap = new Map<
    string,
    { newSesi: number; newRev: number; maintSesi: number; maintRev: number }
  >();

  for (const label of TA_PRODUCT_ORDER) {
    const key = label.trim().toUpperCase();
    canonicalLookup.set(key, label);
    taMap.set(key, { newSesi: 0, newRev: 0, maintSesi: 0, maintRev: 0 });
  }

  let taTotalRevenue = 0;
  let taTotalSessions = 0;
  let taNewSessions = 0;
  let taNewRevenue = 0;
  let taMaintSessions = 0;
  let taMaintRevenue = 0;

  // ── 2. PARTNERSHIP & EVENT ──────────────────────────────────
  const peMap = new Map<string, { label: string; qty: number; revenue: number }>();
  let peTotalRevenue = 0;
  let peTotalQty = 0;

  // ── 3. NON TA ───────────────────────────────────────────────
  const nonTaMap = new Map<
    string,
    { label: string; qty: number; revenue: number }
  >();
  let nonTaTotalRevenue = 0;
  let nonTaTotalQty = 0;

  for (const r of rangeRows) {
    const kat2 = (r.kategori2 || "").trim().toUpperCase();

    if (kat2 === "TA") {
      const rawName = (r.jenisLayanan || r.jenisProduk || "Lainnya").trim();
      const key = rawName.toUpperCase();
      if (!canonicalLookup.has(key)) {
        canonicalLookup.set(key, rawName);
      }
      const cur = taMap.get(key) ?? {
        newSesi: 0,
        newRev: 0,
        maintSesi: 0,
        maintRev: 0,
      };

      const status = (r.status || "").trim().toUpperCase();
      if (status === "MAINTENANCE") {
        cur.maintSesi += r.sesi;
        cur.maintRev += r.nominal;
        taMaintSessions += r.sesi;
        taMaintRevenue += r.nominal;
      } else {
        // NEW, REFERAL, etc. count under NEW USER
        cur.newSesi += r.sesi;
        cur.newRev += r.nominal;
        taNewSessions += r.sesi;
        taNewRevenue += r.nominal;
      }

      taMap.set(key, cur);
      taTotalRevenue += r.nominal;
      taTotalSessions += r.sesi;
    } else if (kat2 === "PE") {
      const rawLabel = (r.jenisProduk || r.jenisLayanan || "Lainnya").trim();
      const key = rawLabel.toUpperCase();
      const cur = peMap.get(key) ?? { label: rawLabel, qty: 0, revenue: 0 };
      cur.qty += r.sesi;
      cur.revenue += r.nominal;
      peMap.set(key, cur);
      peTotalRevenue += r.nominal;
      peTotalQty += r.sesi;
    } else if (kat2 === "NON TA") {
      const rawLabel = (r.detailProduk || r.jenisLayanan || "Lainnya").trim();
      const key = rawLabel.toUpperCase();
      const cur = nonTaMap.get(key) ?? { label: rawLabel, qty: 0, revenue: 0 };
      cur.qty += r.sesi;
      cur.revenue += r.nominal;
      nonTaMap.set(key, cur);
      nonTaTotalRevenue += r.nominal;
      nonTaTotalQty += r.sesi;
    }
  }

  const taProducts: TaProductRow[] = Array.from(taMap.entries())
    .map(([key, v]) => ({
      product: canonicalLookup.get(key) ?? key,
      newSesi: v.newSesi,
      newRev: v.newRev,
      maintSesi: v.maintSesi,
      maintRev: v.maintRev,
      totalSesi: v.newSesi + v.maintSesi,
      totalRev: v.newRev + v.maintRev,
    }))
    .sort((a, b) => {
      if (b.totalSesi !== a.totalSesi) return b.totalSesi - a.totalSesi;
      if (b.totalRev !== a.totalRev) return b.totalRev - a.totalRev;
      return a.product.localeCompare(b.product);
    });

  const peItems: BmiCategoryRow[] = Array.from(peMap.values())
    .map(({ label, qty, revenue }) => ({ keterangan: label, qty, revenue }))
    .sort((a, b) => {
      if (b.qty !== a.qty) return b.qty - a.qty;
      return b.revenue - a.revenue;
    });

  const nonTaItems: BmiCategoryRow[] = Array.from(nonTaMap.values())
    .map(({ label, qty, revenue }) => ({ keterangan: label, qty, revenue }))
    .sort((a, b) => {
      if (b.qty !== a.qty) return b.qty - a.qty;
      return b.revenue - a.revenue;
    });

  return {
    actualRevenue,
    targetRevenue,
    progressPercent,
    remainingPercent,
    gapToTarget,
    taTotalRevenue,
    taTotalSessions,
    taNewSessions,
    taNewRevenue,
    taMaintSessions,
    taMaintRevenue,
    taProducts,
    peTotalRevenue,
    peTotalQty,
    peItems,
    nonTaTotalRevenue,
    nonTaTotalQty,
    nonTaItems,
    lastUpdated: new Date().toLocaleString("id-ID"),
  };
}
