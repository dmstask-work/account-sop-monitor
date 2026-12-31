"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toBlob } from "html-to-image";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import DailyClosingTables from "@/components/daily/DailyClosingTables";
import DailyFilterModal from "@/components/daily/DailyFilterModal";
import { SAMPLE_ROWS } from "@/lib/sampleData";
import { fetchSheetData } from "@/lib/parse";
import { SHEET_URL, fmtDate } from "@/lib/dashboardConfig";
import {
  DEFAULT_DAILY_TARGETS,
  computeDailyMetrics,
  loadDailyDate,
  loadDailyTargets,
  loadLocalDailyPlans,
  saveDailyDate,
  saveDailyTargets,
  saveLocalDailyPlans,
  type DailyPlanEntry,
  type DailyPlansByDate,
  type DailyTargetSettings,
} from "@/lib/dailyMetrics";
import type { SalesRow } from "@/lib/types";

export default function DailyReportPage() {
  const [rows, setRows] = useState<SalesRow[]>(SAMPLE_ROWS);
  const [loading, setLoading] = useState(true);
  const [reportDate, setReportDate] = useState<string>(() =>
    fmtDate(new Date())
  );
  const [settings, setSettings] = useState<DailyTargetSettings>(
    DEFAULT_DAILY_TARGETS
  );
  const [plansByDate, setPlansByDate] = useState<DailyPlansByDate>({});
  const [sheetsConfigured, setSheetsConfigured] = useState(false);
  const [isSavingPlan, setIsSavingPlan] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isCapturingLandscape, setIsCapturingLandscape] = useState(false);
  const [copiedLandscape, setCopiedLandscape] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);

  // Load local settings + local plans, then hydrate from Google Sheets (/api/daily-plan)
  useEffect(() => {
    setSettings(loadDailyTargets());
    const storedDate = loadDailyDate();
    if (storedDate) setReportDate(storedDate);
    const localPlans = loadLocalDailyPlans();
    setPlansByDate(localPlans);

    let cancelled = false;
    fetch("/api/daily-plan", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setSheetsConfigured(Boolean(data?.configured));
        if (data?.ok && data?.plans && typeof data.plans === "object") {
          const merged = { ...localPlans, ...data.plans };
          setPlansByDate(merged);
          saveLocalDailyPlans(merged);
        }
      })
      .catch(() => {
        // Keep localStorage fallback silently
      });

    return () => {
      cancelled = true;
    };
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
    () => computeDailyMetrics(rows, reportDate, settings, plansByDate),
    [rows, reportDate, settings, plansByDate]
  );

  const peProducts = useMemo(
    () => metrics.peRows.map((r) => ({ key: r.key, label: r.label })),
    [metrics.peRows]
  );

  const handleApplyFilter = useCallback(
    async ({
      reportDate: nextDate,
      planEntry,
      settings: nextSettings,
    }: {
      reportDate: string;
      planEntry: DailyPlanEntry;
      settings: DailyTargetSettings;
    }) => {
      setIsSavingPlan(true);
      setReportDate(nextDate);
      setSettings(nextSettings);
      saveDailyDate(nextDate);
      saveDailyTargets(nextSettings);

      setPlansByDate((prev) => {
        const updated = { ...prev, [nextDate]: planEntry };
        saveLocalDailyPlans(updated);
        return updated;
      });

      try {
        await fetch("/api/daily-plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            date: nextDate,
            ta: planEntry.ta,
            gdcPlan: planEntry.gdcPlan,
          }),
        });
      } catch (err) {
        console.warn("Could not sync daily plan to Google Sheets:", err);
      } finally {
        setIsSavingPlan(false);
        setFilterOpen(false);
      }
    },
    []
  );

  const captureReport = useCallback(
    async (mode: "default" | "landscape") => {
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
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        );

        const exportWidth = isLandscape ? 1920 : node.scrollWidth;
        const exportHeight = isLandscape
          ? Math.max(1080, node.scrollHeight)
          : node.scrollHeight;

        const blob = await toBlob(node, {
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
            link.download = `daily-report${isLandscape ? "-landscape" : ""}-${reportDate}.png`;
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
    },
    [reportDate]
  );

  const handleCapture = useCallback(
    () => captureReport("default"),
    [captureReport]
  );

  const handleCaptureLandscape = useCallback(
    () => captureReport("landscape"),
    [captureReport]
  );

  return (
    <div className="page bmi-page daily-page" ref={reportRef}>
      <Header
        title="Daily Report"
        subtitle="PT Bhakti Manusia Indonesia"
        activeTab="daily"
        periodOverride={metrics.formattedDateFull}
        onOpenFilter={() => setFilterOpen(true)}
        onCapture={handleCapture}
        isCapturing={isCapturing}
        copied={copied}
        onCaptureLandscape={handleCaptureLandscape}
        isCapturingLandscape={isCapturingLandscape}
        copiedLandscape={copiedLandscape}
        variant="brand"
      />

      <main className="container main bmi-main daily-main">
        {loading ? (
          <div className="loading" role="status">
            <span className="spinner" aria-hidden="true" />
            Memuat data Daily Report…
          </div>
        ) : (
          <DailyClosingTables metrics={metrics} />
        )}
      </main>

      <Footer lastUpdated={metrics.lastUpdated} />

      <DailyFilterModal
        open={filterOpen}
        reportDate={reportDate}
        settings={settings}
        plansByDate={plansByDate}
        peProducts={peProducts}
        sheetsConfigured={sheetsConfigured}
        isSaving={isSavingPlan}
        onClose={() => setFilterOpen(false)}
        onApply={handleApplyFilter}
      />
    </div>
  );
}
