import {
  countRemainingWorkingDays,
  countWorkingDaysInMonth,
} from "./holidays";
import { parseDate } from "./parse";
import type { SalesRow } from "./types";

export type DailyPlanTier = "hit" | "mid" | "low" | "none";

export interface DailyTaTargetConfig {
  salesKey: string; // e.g. "MS AYU"
  label: string; // e.g. "Ayu"
  planHarian: number; // default fallback in full IDR
  targetBulan: number; // in full IDR
}

export interface DailyGdcTargetConfig {
  label: string;
  planHarian: number; // default daily revenue plan in full IDR
  targetBulan: number; // in full IDR
}

export interface DailyTargetSettings {
  ta: DailyTaTargetConfig[];
  taTotalTargetOverride?: number;
  peTargets: Record<string, number>; // keyed by uppercase PE label (col H + col I)
  gdc: DailyGdcTargetConfig;
  extraHolidays?: string[];
}

export interface DailyPlanEntry {
  ta: Record<string, number>; // keyed by salesKey ("MS AYU", etc.), in full IDR
  gdcPlan: number; // daily revenue plan for GDC in full IDR
}

export type DailyPlansByDate = Record<string, DailyPlanEntry>;

export interface DailyTaRow {
  salesKey: string;
  label: string;
  todaySesi: number;
  todayRev: number;
  planHarian: number;
  targetBulan: number;
  mtdRev: number;
  gapHarian: number; // (mtdRev - targetBulan) / hariSisa (+ surplus, - deficit)
  gapAkhirBulan: number; // 0 if mtdRev >= targetBulan, else mtdRev - targetBulan (< 0)
  hariSisa: number;
  resultTier: DailyPlanTier;
}

export interface DailyPeRow {
  key: string; // uppercase normalized key
  label: string; // combined Col H (KATEGORI) + Col I (Jenis Produk)
  todayItem: number;
  todayRev: number;
  targetHarian: number; // Math.max(0, targetBulan - mtdRev) / hariTersisa
  gapHarian: number; // (mtdRev - targetBulan) / hariTersisa (+ surplus, - deficit)
  targetBulan: number;
  mtdRev: number;
  gapAkhirBulan: number; // 0 if mtdRev >= targetBulan, else mtdRev - targetBulan (< 0)
  hariTersisa: number;
  resultTier: DailyPlanTier;
}

export interface DailyGdcRow {
  label: string;
  todayItem: number;
  todayRev: number;
  targetRevHarian: number; // Admin daily revenue plan (or fallback remaining/hariSisa)
  gapRevHarian: number; // todayRev - targetRevHarian
  targetBulan: number;
  mtdRev: number;
  gapHarian: number; // (mtdRev - targetBulan) / hariSisa (+ surplus, - deficit)
  gapAkhirBulan: number; // 0 if mtdRev >= targetBulan, else mtdRev - targetBulan (< 0)
  hariSisa: number;
  resultTier: DailyPlanTier;
}

export interface DailyReportMetrics {
  reportDate: string; // YYYY-MM-DD
  formattedDateFull: string; // e.g. "Rabu, 30 Desember 2026"
  monthName: string; // e.g. "Desember"
  totalWorkingDays: number;
  hariSisa: number;
  grandTodayRev: number;
  grandMtdRev: number;
  grandTargetBulan: number;
  taRows: DailyTaRow[];
  taTotal: {
    todaySesi: number;
    todayRev: number;
    planHarian: number;
    targetBulan: number;
    mtdRev: number;
    gapHarian: number;
    gapAkhirBulan: number;
  };
  peRows: DailyPeRow[];
  peTotal: {
    todayItem: number;
    todayRev: number;
    targetHarian: number;
    gapHarian: number;
    targetBulan: number;
    mtdRev: number;
    gapAkhirBulan: number;
  };
  gdcRow: DailyGdcRow;
  lastUpdated: string;
}

export const DAILY_TARGETS_STORAGE_KEY = "sop-dashboard-daily-targets-v3";
export const DAILY_PLANS_STORAGE_KEY = "sop-dashboard-daily-plans-by-date-v2";
export const DAILY_DATE_STORAGE_KEY = "sop-dashboard-daily-date";

export const DEFAULT_DAILY_TARGETS: DailyTargetSettings = {
  ta: [
    {
      salesKey: "MS AYU",
      label: "Ayu",
      planHarian: 1_160_000,
      targetBulan: 35_000_000,
    },
    {
      salesKey: "MS ARINA",
      label: "Arina",
      planHarian: 1_160_000,
      targetBulan: 35_000_000,
    },
    {
      salesKey: "MS SHINTA",
      label: "Shinta",
      planHarian: 1_199_000,
      targetBulan: 35_000_000,
    },
    {
      salesKey: "MS NUR",
      label: "Nur",
      planHarian: 1_157_000,
      targetBulan: 25_000_000,
    },
    {
      salesKey: "MS YUYUN",
      label: "Yuyun",
      planHarian: 1_199_000,
      targetBulan: 35_000_000,
    },
  ],
  taTotalTargetOverride: 185_000_000,
  peTargets: {
    "HADIR - WS FA JAKARTA": 14_775_000,
    "HADIR - WS BM JAKARTA": 14_775_000,
    "WP - TERAPI KELUARGA INTEGRATIF": 25_875_000,
    "WP DBT": 0,
  },
  gdc: {
    label: "GDC Consultant",
    planHarian: 4_975_000,
    targetBulan: 70_000_000,
  },
  extraHolidays: [],
};

export function loadDailyTargets(): DailyTargetSettings {
  try {
    const raw =
      localStorage.getItem(DAILY_TARGETS_STORAGE_KEY) ??
      localStorage.getItem("sop-dashboard-daily-targets-v2");
    if (!raw) return DEFAULT_DAILY_TARGETS;
    const parsed = JSON.parse(raw) as Partial<DailyTargetSettings>;
    return {
      ta:
        Array.isArray(parsed.ta) && parsed.ta.length > 0
          ? parsed.ta.map((t) => ({
              salesKey: t.salesKey,
              label: t.label,
              planHarian: Number(t.planHarian) || 0,
              targetBulan: Number(t.targetBulan) || 0,
            }))
          : DEFAULT_DAILY_TARGETS.ta,
      taTotalTargetOverride:
        parsed.taTotalTargetOverride !== undefined
          ? parsed.taTotalTargetOverride
          : DEFAULT_DAILY_TARGETS.taTotalTargetOverride,
      peTargets:
        parsed.peTargets && typeof parsed.peTargets === "object"
          ? { ...DEFAULT_DAILY_TARGETS.peTargets, ...parsed.peTargets }
          : DEFAULT_DAILY_TARGETS.peTargets,
      gdc: parsed.gdc
        ? {
            label: parsed.gdc.label || DEFAULT_DAILY_TARGETS.gdc.label,
            planHarian:
              Number(parsed.gdc.planHarian) ||
              DEFAULT_DAILY_TARGETS.gdc.planHarian,
            targetBulan:
              Number(parsed.gdc.targetBulan) ||
              DEFAULT_DAILY_TARGETS.gdc.targetBulan,
          }
        : DEFAULT_DAILY_TARGETS.gdc,
      extraHolidays: Array.isArray(parsed.extraHolidays)
        ? parsed.extraHolidays
        : [],
    };
  } catch {
    return DEFAULT_DAILY_TARGETS;
  }
}

export function saveDailyTargets(settings: DailyTargetSettings): void {
  try {
    localStorage.setItem(DAILY_TARGETS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadLocalDailyPlans(): DailyPlansByDate {
  try {
    const raw = localStorage.getItem(DAILY_PLANS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object"
      ? (parsed as DailyPlansByDate)
      : {};
  } catch {
    return {};
  }
}

export function saveLocalDailyPlans(plans: DailyPlansByDate): void {
  try {
    localStorage.setItem(DAILY_PLANS_STORAGE_KEY, JSON.stringify(plans));
  } catch {
    // ignore
  }
}

export function loadDailyDate(): string | null {
  try {
    return localStorage.getItem(DAILY_DATE_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function saveDailyDate(isoDate: string): void {
  try {
    localStorage.setItem(DAILY_DATE_STORAGE_KEY, isoDate);
  } catch {
    // ignore
  }
}

/** Resolve the active DailyPlanEntry for a specific date, falling back to latest earlier date or defaults. */
export function resolveDailyPlanForDate(
  reportDate: string,
  plansByDate: DailyPlansByDate,
  settings: DailyTargetSettings
): DailyPlanEntry {
  const exact = plansByDate[reportDate];
  if (exact) return exact;

  const earlierDates = Object.keys(plansByDate)
    .filter((d) => d <= reportDate)
    .sort();
  if (earlierDates.length > 0) {
    return plansByDate[earlierDates[earlierDates.length - 1]];
  }

  const defaultTa: Record<string, number> = {};
  for (const cfg of settings.ta) {
    defaultTa[cfg.salesKey.trim().toUpperCase()] = cfg.planHarian;
  }
  return {
    ta: defaultTa,
    gdcPlan: settings.gdc.planHarian,
  };
}

/** Combine Col H (KATEGORI) + Col I (Jenis Produk) cleanly for PE program names. */
export function buildPeProgramLabel(row: SalesRow): string {
  const kat = (row.kategori || "").trim();
  const prod = (row.jenisProduk || "").trim();
  if (kat && prod) {
    const katUpper = kat.toUpperCase();
    const prodUpper = prod.toUpperCase();
    if (prodUpper === katUpper || prodUpper.startsWith(`${katUpper} `)) {
      return prod;
    }
    return `${kat} - ${prod}`;
  }
  return prod || kat || (row.jenisLayanan || "").trim() || "Lainnya";
}

/** Format full Rupiah value into thousands (e.g. 35_353_000 -> "35.353,0" or "35.353"). */
export function formatK(value: number, decimals = 0): string {
  const k = value / 1000;
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(k);
}

/** Format thousands with explicit '+' for surplus and '-' for deficit. */
export function formatSignedK(value: number, decimals = 1): string {
  if (Math.abs(value) < 0.5) return "0";
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${formatK(value, decimals)}`;
}

/**
 * 3-tier conditional formatting for Result Hari Ini vs Plan Harian:
 * - >= 100% -> "hit" (pastel green)
 * - 50% <= ratio < 100% -> "mid" (pastel yellow)
 * - < 50% -> "low" (pastel red)
 */
export function getDailyPlanTier(actual: number, plan: number): DailyPlanTier {
  if (plan <= 0) return "none";
  if (actual >= plan) return "hit";
  if (actual >= plan * 0.5) return "mid";
  return "low";
}

function dateKey(row: SalesRow): string | null {
  const d = parseDate(row.tanggal);
  if (!d) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function parseIsoParts(iso: string): {
  year: number;
  month: number;
  day: number;
} {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
    };
  }
  return { year: y, month: m, day: d };
}

/**
 * Exclusive row classification for Daily Report:
 * 1. MHCU FOR COMPANY: MS DHEA -> "PE"; B2B or GDC -> "GDC"
 * 2. Closing TA: detailProduk in ["TA", "MP"]
 * 3. Closing PE: detailProduk === "PE" (or kategori2 === "PE")
 * 4. Closing GDC: detailProduk/jenisLayanan includes "PROJECT BUSINESS CONSULTANT (GDC)" (or namaSales === "GDC")
 */
function classifyDailyRow(row: SalesRow): "TA" | "PE" | "GDC" | null {
  const detail = (row.detailProduk || "").trim().toUpperCase();
  const layanan = (row.jenisLayanan || "").trim().toUpperCase();
  const kat1 = (row.kategori || "").trim().toUpperCase();
  const kat2 = (row.kategori2 || "").trim().toUpperCase();
  const sales = (row.namaSales || "").trim().toUpperCase();

  const isMhcuCompany =
    layanan.includes("MHCU FOR COMPANY") || kat1.includes("MHCU FOR COMPANY");
  if (isMhcuCompany) {
    if (sales === "MS DHEA") return "PE";
    if (sales === "B2B" || sales === "GDC") return "GDC";
  }

  if (detail === "TA" || detail === "MP") {
    return "TA";
  }

  if (detail === "PE" || kat2 === "PE") {
    return "PE";
  }

  if (
    detail.includes("PROJECT BUSINESS CONSULTANT (GDC)") ||
    layanan.includes("PROJECT BUSINESS CONSULTANT (GDC)") ||
    sales === "GDC"
  ) {
    return "GDC";
  }

  return null;
}

/**
 * Compute all metrics for the Daily Report view on a given date (YYYY-MM-DD).
 * MTD runs from the 1st of that month through H-1 (strictly before reportDate).
 */
export function computeDailyMetrics(
  rows: SalesRow[],
  reportDate: string,
  settings: DailyTargetSettings,
  plansByDate: DailyPlansByDate = {}
): DailyReportMetrics {
  const { year, month, day } = parseIsoParts(reportDate);
  const dateObj = new Date(year, month - 1, day);

  const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;
  const extraHolidays = settings.extraHolidays ?? [];
  const totalWorkingDays = countWorkingDaysInMonth(year, month, extraHolidays);
  const hariSisa = countRemainingWorkingDays(year, month, day, extraHolidays);

  const formattedDateFull = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(dateObj);

  const monthName = new Intl.DateTimeFormat("id-ID", {
    month: "long",
  }).format(dateObj);

  const activePlan = resolveDailyPlanForDate(reportDate, plansByDate, settings);

  // Filter MTD (1 .. H-1) and Today (=== reportDate)
  const mtdRows: SalesRow[] = [];
  const todayRows: SalesRow[] = [];
  for (const r of rows) {
    const k = dateKey(r);
    if (!k) continue;
    if (k >= monthStart && k < reportDate) {
      mtdRows.push(r);
    } else if (k === reportDate) {
      todayRows.push(r);
    }
  }

  // ── 1. CLOSING TA ───────────────────────────────────────────
  const taMtdMap = new Map<string, number>();
  const taTodayMap = new Map<string, { sesi: number; rev: number }>();

  for (const r of mtdRows) {
    if (classifyDailyRow(r) !== "TA") continue;
    const sales = (r.namaSales || "").trim().toUpperCase();
    if (!sales) continue;
    taMtdMap.set(sales, (taMtdMap.get(sales) ?? 0) + r.nominal);
  }

  for (const r of todayRows) {
    if (classifyDailyRow(r) !== "TA") continue;
    const sales = (r.namaSales || "").trim().toUpperCase();
    if (!sales) continue;
    const cur = taTodayMap.get(sales) ?? { sesi: 0, rev: 0 };
    cur.sesi += r.sesi;
    cur.rev += r.nominal;
    taTodayMap.set(sales, cur);
  }

  const taRows: DailyTaRow[] = settings.ta.map((cfg) => {
    const key = cfg.salesKey.trim().toUpperCase();
    const today = taTodayMap.get(key) ?? { sesi: 0, rev: 0 };
    const mtdRev = taMtdMap.get(key) ?? 0;
    const planHarian =
      activePlan.ta[key] !== undefined ? activePlan.ta[key] : cfg.planHarian;
    const diff = mtdRev - cfg.targetBulan;
    const gapHarian = diff / hariSisa;
    const gapAkhirBulan = diff >= 0 ? 0 : diff;
    return {
      salesKey: key,
      label: cfg.label,
      todaySesi: today.sesi,
      todayRev: today.rev,
      planHarian,
      targetBulan: cfg.targetBulan,
      mtdRev,
      gapHarian,
      gapAkhirBulan,
      hariSisa,
      resultTier: getDailyPlanTier(today.rev, planHarian),
    };
  });

  const taTotalTodaySesi = taRows.reduce((s, r) => s + r.todaySesi, 0);
  const taTotalTodayRev = taRows.reduce((s, r) => s + r.todayRev, 0);
  const taTotalPlanHarian = taRows.reduce((s, r) => s + r.planHarian, 0);
  const taSumTargets = taRows.reduce((s, r) => s + r.targetBulan, 0);
  const taTotalTarget =
    settings.taTotalTargetOverride && settings.taTotalTargetOverride > 0
      ? settings.taTotalTargetOverride
      : taSumTargets;
  const taTotalMtd = taRows.reduce((s, r) => s + r.mtdRev, 0);
  const taTotalDiff = taTotalMtd - taTotalTarget;
  const taTotalGapHarian = taTotalDiff / hariSisa;
  const taTotalGapAkhir = taTotalDiff >= 0 ? 0 : taTotalDiff;

  // ── 2. CLOSING PE (Dynamic from Col H KATEGORI + Col I Jenis Produk) ──
  const peLabelByKey = new Map<string, string>();
  const peMtdAccum = new Map<string, number>();
  const peTodayAccum = new Map<string, { item: number; rev: number }>();

  for (const r of mtdRows) {
    if (classifyDailyRow(r) !== "PE") continue;
    const label = buildPeProgramLabel(r);
    const key = label.toUpperCase();
    if (!peLabelByKey.has(key)) peLabelByKey.set(key, label);
    peMtdAccum.set(key, (peMtdAccum.get(key) ?? 0) + r.nominal);
  }

  for (const r of todayRows) {
    if (classifyDailyRow(r) !== "PE") continue;
    const label = buildPeProgramLabel(r);
    const key = label.toUpperCase();
    if (!peLabelByKey.has(key)) peLabelByKey.set(key, label);
    const cur = peTodayAccum.get(key) ?? { item: 0, rev: 0 };
    cur.item += r.sesi;
    cur.rev += r.nominal;
    peTodayAccum.set(key, cur);
  }

  const peRows: DailyPeRow[] = Array.from(peLabelByKey.entries())
    .map(([key, label]) => {
      const today = peTodayAccum.get(key) ?? { item: 0, rev: 0 };
      const mtdRev = peMtdAccum.get(key) ?? 0;
      const targetBulan = settings.peTargets[key] ?? 0;
      const diff = mtdRev - targetBulan;
      const gapAkhirBulan = diff >= 0 ? 0 : diff;
      const gapHarian = diff / hariSisa;
      const targetHarian = Math.max(0, targetBulan - mtdRev) / hariSisa;
      return {
        key,
        label,
        todayItem: today.item,
        todayRev: today.rev,
        targetHarian,
        gapHarian,
        targetBulan,
        mtdRev,
        gapAkhirBulan,
        hariTersisa: hariSisa,
        resultTier: getDailyPlanTier(today.rev, targetHarian),
      };
    })
    .sort((a, b) => b.mtdRev - a.mtdRev || a.label.localeCompare(b.label));

  const peTotalTodayItem = peRows.reduce((s, r) => s + r.todayItem, 0);
  const peTotalTodayRev = peRows.reduce((s, r) => s + r.todayRev, 0);
  const peTotalTarget = peRows.reduce((s, r) => s + r.targetBulan, 0);
  const peTotalMtd = peRows.reduce((s, r) => s + r.mtdRev, 0);
  const peTotalDiff = peTotalMtd - peTotalTarget;
  const peTotalGapHarian = peTotalDiff / hariSisa;
  const peTotalGapAkhir = peTotalDiff >= 0 ? 0 : peTotalDiff;
  const peTotalTargetHarian = Math.max(0, peTotalTarget - peTotalMtd) / hariSisa;

  // ── 3. CLOSING GDC PROJECT ──────────────────────────────────
  const gdcMtdRev = mtdRows
    .filter((r) => classifyDailyRow(r) === "GDC")
    .reduce((sum, r) => sum + r.nominal, 0);
  const gdcTodayRows = todayRows.filter((r) => classifyDailyRow(r) === "GDC");
  const gdcTodayItem = gdcTodayRows.reduce((sum, r) => sum + r.sesi, 0);
  const gdcTodayRev = gdcTodayRows.reduce((sum, r) => sum + r.nominal, 0);

  const gdcDiff = gdcMtdRev - settings.gdc.targetBulan;
  const gdcGapHarian = gdcDiff / hariSisa;
  const gdcGapAkhir = gdcDiff >= 0 ? 0 : gdcDiff;
  const gdcTargetRevHarian =
    activePlan.gdcPlan !== undefined && activePlan.gdcPlan > 0
      ? activePlan.gdcPlan
      : Math.max(0, settings.gdc.targetBulan - gdcMtdRev) / hariSisa;

  const gdcRow: DailyGdcRow = {
    label: settings.gdc.label,
    todayItem: gdcTodayItem,
    todayRev: gdcTodayRev,
    targetRevHarian: gdcTargetRevHarian,
    gapRevHarian: gdcTodayRev - gdcTargetRevHarian,
    targetBulan: settings.gdc.targetBulan,
    mtdRev: gdcMtdRev,
    gapHarian: gdcGapHarian,
    gapAkhirBulan: gdcGapAkhir,
    hariSisa,
    resultTier: getDailyPlanTier(gdcTodayRev, gdcTargetRevHarian),
  };

  return {
    reportDate,
    formattedDateFull,
    monthName,
    totalWorkingDays,
    hariSisa,
    grandTodayRev: taTotalTodayRev + peTotalTodayRev + gdcTodayRev,
    grandMtdRev: taTotalMtd + peTotalMtd + gdcMtdRev,
    grandTargetBulan: taTotalTarget + peTotalTarget + settings.gdc.targetBulan,
    taRows,
    taTotal: {
      todaySesi: taTotalTodaySesi,
      todayRev: taTotalTodayRev,
      planHarian: taTotalPlanHarian,
      targetBulan: taTotalTarget,
      mtdRev: taTotalMtd,
      gapHarian: taTotalGapHarian,
      gapAkhirBulan: taTotalGapAkhir,
    },
    peRows,
    peTotal: {
      todayItem: peTotalTodayItem,
      todayRev: peTotalTodayRev,
      targetHarian: peTotalTargetHarian,
      gapHarian: peTotalGapHarian,
      targetBulan: peTotalTarget,
      mtdRev: peTotalMtd,
      gapAkhirBulan: peTotalGapAkhir,
    },
    gdcRow,
    lastUpdated: new Date().toLocaleString("id-ID"),
  };
}
