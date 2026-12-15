"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toBlob } from "html-to-image";
import Header from "@/components/Header";
import FilterModal from "@/components/FilterModal";
import Footer from "@/components/Footer";
import BmiSummary from "@/components/bmi/BmiSummary";
import TaOverallTable from "@/components/bmi/TaOverallTable";
import BreakdownTable from "@/components/bmi/BreakdownTable";
import { SAMPLE_ROWS } from "@/lib/sampleData";
import { fetchSheetData } from "@/lib/parse";
import { computeBmiMetrics } from "@/lib/bmiMetrics";
import {
  DEFAULT_GLOBAL_TARGET,
  SHEET_URL,
  currentMonthToDate,
  loadStoredDateRange,
  loadStoredTargets,
  saveStoredDateRange,
  saveStoredTargets,
} from "@/lib/dashboardConfig";
import type { DateRange, SalesRow } from "@/lib/types";

export default function ReportBmiPage() {
  const [rows, setRows] = useState<SalesRow[]>(SAMPLE_ROWS);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState<DateRange | null>(
    currentMonthToDate
  );
  const [target, setTarget] = useState<number>(DEFAULT_GLOBAL_TARGET);
  const [filterOpen, setFilterOpen] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isCapturingLandscape, setIsCapturingLandscape] = useState(false);
  const [copiedLandscape, setCopiedLandscape] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stored = loadStoredTargets();
    setTarget(stored.target);

    const storedRange = loadStoredDateRange();
    if (storedRange !== undefined) {
      setDateRange(storedRange);
    }
  }, []);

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
    () => computeBmiMetrics(rows, target, dateRange),
    [rows, target, dateRange]
  );

  const handleApplyFilter = useCallback(
    ({
      dateRange: nextRange,
      globalTarget,
    }: {
      dateRange: DateRange | null;
      globalTarget: number;
    }) => {
      setDateRange(nextRange);
      setTarget(globalTarget);
      saveStoredDateRange(nextRange);
      saveStoredTargets(globalTarget);
      setFilterOpen(false);
    },
    []
  );

  const captureReport = useCallback(async (mode: "default" | "landscape") => {
    const node = reportRef.current;
    if (!node) return;
    const isLandscape = mode === "landscape";

    if (isLandscape) {
      setIsCapturingLandscape(true);
      setCopiedLandscape(false);
    } else {
      setIsCapturing(true);
      setCopied(false);
    }

    document.body.classList.add("is-exporting");
    if (isLandscape) {
      document.body.classList.add("is-exporting-landscape");
    }

    try {
      // Wait two paint frames so export layout settles
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      );

      const exportWidth = isLandscape ? 1920 : node.scrollWidth;
      const exportHeight = isLandscape
        ? Math.max(1080, node.scrollHeight)
        : node.scrollHeight;

      const exportOptions = {
        pixelRatio: isLandscape ? 2 : 2.5,
        backgroundColor: "#eef3f8",
        cacheBust: true,
        width: exportWidth,
        height: exportHeight,
        style: {
          margin: "0",
          transform: "none",
        },
      };

      const blob = await toBlob(node, exportOptions);
      if (!blob) throw new Error("Failed to render image");

      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
      if (isLandscape) {
        setCopiedLandscape(true);
        window.setTimeout(() => setCopiedLandscape(false), 2000);
      } else {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }
    } catch (err) {
      console.error("Copy failed:", err);
      try {
        const exportWidth = isLandscape ? 1920 : node.scrollWidth;
        const exportHeight = isLandscape
          ? Math.max(1080, node.scrollHeight)
          : node.scrollHeight;
        const dataUrl = await toBlob(node, {
          pixelRatio: isLandscape ? 2 : 2.5,
          backgroundColor: "#eef3f8",
          cacheBust: true,
          width: exportWidth,
          height: exportHeight,
          style: {
            margin: "0",
            transform: "none",
          },
        });
        if (dataUrl) {
          const link = document.createElement("a");
          link.download = `report-bmi${isLandscape ? "-landscape" : ""}-${new Date()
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
      document.body.classList.remove("is-exporting", "is-exporting-landscape");
      if (isLandscape) {
        setIsCapturingLandscape(false);
      } else {
        setIsCapturing(false);
      }
    }
  }, []);

  const handleCapture = useCallback(
    () => captureReport("default"),
    [captureReport]
  );

  const handleCaptureLandscape = useCallback(
    () => captureReport("landscape"),
    [captureReport]
  );

  return (
    <div className="page bmi-page" ref={reportRef}>
      <Header
        title="Report BMI"
        subtitle="PT Bhakti Manusia Indonesia"
        dateRange={dateRange}
        navHref="/"
        navLabel="Sales Report"
        onOpenFilter={() => setFilterOpen(true)}
        onCapture={handleCapture}
        isCapturing={isCapturing}
        copied={copied}
        onCaptureLandscape={handleCaptureLandscape}
        isCapturingLandscape={isCapturingLandscape}
        copiedLandscape={copiedLandscape}
        variant="brand"
      />

      <main className="container main bmi-main">
        {loading ? (
          <div className="loading" role="status">
            <span className="spinner" aria-hidden="true" />
            Memuat data Report BMI…
          </div>
        ) : (
          <>
            <BmiSummary
              dateRange={dateRange}
              actualRevenue={metrics.actualRevenue}
              targetRevenue={metrics.targetRevenue}
              progressPercent={metrics.progressPercent}
              remainingPercent={metrics.remainingPercent}
              gapToTarget={metrics.gapToTarget}
              taTotalRevenue={metrics.taTotalRevenue}
              peTotalRevenue={metrics.peTotalRevenue}
              nonTaTotalRevenue={metrics.nonTaTotalRevenue}
            />

            <TaOverallTable
              products={metrics.taProducts}
              totalRevenue={metrics.taTotalRevenue}
              totalSessions={metrics.taTotalSessions}
              newSessions={metrics.taNewSessions}
              newRevenue={metrics.taNewRevenue}
              maintSessions={metrics.taMaintSessions}
              maintRevenue={metrics.taMaintRevenue}
            />

            <div className="bmi-bottom-grid">
              <BreakdownTable
                title="Partnership & Event"
                totalLabel="Total Revenue PE"
                totalRevenue={metrics.peTotalRevenue}
                totalQty={metrics.peTotalQty}
                items={metrics.peItems}
                accent="pe"
              />
              <BreakdownTable
                title="Non TA"
                totalLabel="Total Revenue"
                totalRevenue={metrics.nonTaTotalRevenue}
                totalQty={metrics.nonTaTotalQty}
                items={metrics.nonTaItems}
                accent="nonta"
              />
            </div>
          </>
        )}
      </main>

      <Footer lastUpdated={metrics.lastUpdated} />

      <FilterModal
        open={filterOpen}
        dateRange={dateRange}
        globalTarget={target}
        showSalesTargets={false}
        onClose={() => setFilterOpen(false)}
        onApply={handleApplyFilter}
      />
    </div>
  );
}
