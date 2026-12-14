"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toBlob } from "html-to-image";
import Header from "@/components/Header";
import TopStats from "@/components/TopStats";
import SalesCards from "@/components/SalesCards";
import RevenueTables from "@/components/RevenueTables";
import FilterModal from "@/components/FilterModal";
import Footer from "@/components/Footer";
import { SAMPLE_ROWS } from "@/lib/sampleData";
import { fetchSheetData } from "@/lib/parse";
import { computeMetrics } from "@/lib/metrics";
import {
  DEFAULT_GLOBAL_TARGET,
  DEFAULT_SALES_TARGETS,
  SHEET_URL,
  currentMonthToDate,
  loadStoredDateRange,
  loadStoredTargets,
  saveStoredDateRange,
  saveStoredTargets,
} from "@/lib/dashboardConfig";
import type { DateRange, SalesRow } from "@/lib/types";

export default function DashboardPage() {
  const [rows, setRows] = useState<SalesRow[]>(SAMPLE_ROWS);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState<DateRange | null>(
    currentMonthToDate
  );
  const [target, setTarget] = useState<number>(DEFAULT_GLOBAL_TARGET);
  const [salesTargets, setSalesTargets] =
    useState<Record<string, number>>(DEFAULT_SALES_TARGETS);
  const [filterOpen, setFilterOpen] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [copied, setCopied] = useState(false);
  const dashboardRef = useRef<HTMLDivElement>(null);

  // Load persisted targets & dateRange from localStorage
  useEffect(() => {
    const stored = loadStoredTargets();
    setTarget(stored.target);
    setSalesTargets(stored.salesTargets);

    const storedRange = loadStoredDateRange();
    if (storedRange !== undefined) {
      setDateRange(storedRange);
    }
  }, []);

  // Fetch live data
  useEffect(() => {
    let cancelled = false;
    fetchSheetData(SHEET_URL, SAMPLE_ROWS).then((data) => {
      if (cancelled) return;
      setRows(data);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const metrics = useMemo(
    () => computeMetrics(rows, target, dateRange, salesTargets),
    [rows, target, dateRange, salesTargets]
  );

  const salesNames = useMemo(
    () => metrics.salespersons.map((s) => s.name),
    [metrics.salespersons]
  );

  const handleApplyFilter = useCallback(
    ({
      dateRange: nextRange,
      globalTarget,
      salesTargets: nextSalesTargets,
    }: {
      dateRange: DateRange | null;
      globalTarget: number;
      salesTargets?: Record<string, number>;
    }) => {
      setDateRange(nextRange);
      setTarget(globalTarget);
      saveStoredDateRange(nextRange);
      if (nextSalesTargets) {
        setSalesTargets(nextSalesTargets);
        saveStoredTargets(globalTarget, nextSalesTargets);
      } else {
        saveStoredTargets(globalTarget);
      }
      setFilterOpen(false);
    },
    []
  );

  const handleCapture = useCallback(async () => {
    if (!dashboardRef.current) return;
    setIsCapturing(true);
    setCopied(false);
    document.body.classList.add("is-exporting");
    try {
      const blob = await toBlob(dashboardRef.current, {
        pixelRatio: 3,
        backgroundColor: "oklch(97% 0.012 240)",
        cacheBust: true,
      });
      if (!blob) throw new Error("Failed to render image");

      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Copy failed:", err);
      try {
        const dataUrl = await toBlob(dashboardRef.current, {
          pixelRatio: 3,
          backgroundColor: "oklch(97% 0.012 240)",
          cacheBust: true,
        });
        if (dataUrl) {
          const link = document.createElement("a");
          link.download = `sales-performance-${new Date()
            .toISOString()
            .slice(0, 10)}.png`;
          link.href = URL.createObjectURL(dataUrl);
          link.click();
          URL.revokeObjectURL(link.href);
        }
      } catch {
        // ignore fallback failure
      }
    } finally {
      document.body.classList.remove("is-exporting");
      setIsCapturing(false);
    }
  }, []);

  return (
    <div className="page" ref={dashboardRef}>
      <Header
        title="Sales Performance Report"
        subtitle="PT Bhakti Manusia Indonesia"
        dateRange={dateRange}
        navHref="/report-bmi"
        navLabel="Report BMI"
        onOpenFilter={() => setFilterOpen(true)}
        onCapture={handleCapture}
        isCapturing={isCapturing}
        copied={copied}
      />

      <main className="container main">
        {loading ? (
          <div className="loading" role="status">
            <span className="spinner" aria-hidden="true" />
            Memuat data…
          </div>
        ) : (
          <>
            <TopStats
              totalRevenue={metrics.totalRevenue}
              totalSessions={metrics.totalSessions}
              target={metrics.target}
              percentOfTarget={metrics.percentOfTarget}
              gapToTarget={metrics.gapToTarget}
            />

            <SalesCards salespersons={metrics.salespersons} />

            <RevenueTables
              serviceBreakdown={metrics.serviceBreakdown}
              salesBreakdown={metrics.salesBreakdown}
              servicePercentVsLastMonth={metrics.servicePercentVsLastMonth}
              serviceTotalPercentVsLastMonth={
                metrics.serviceTotalPercentVsLastMonth
              }
              salesPercentVsLastMonth={metrics.salesPercentVsLastMonth}
            />
          </>
        )}
      </main>

      <Footer lastUpdated={metrics.lastUpdated} />

      <FilterModal
        open={filterOpen}
        dateRange={dateRange}
        globalTarget={target}
        salesTargets={salesTargets}
        salesNames={salesNames}
        showSalesTargets={true}
        onClose={() => setFilterOpen(false)}
        onApply={handleApplyFilter}
      />
    </div>
  );
}
