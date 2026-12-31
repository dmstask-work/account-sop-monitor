"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { fmtDate, formatReadableDate } from "@/lib/dashboardConfig";
import {
  countRemainingWorkingDays,
  countWorkingDaysInMonth,
} from "@/lib/holidays";
import {
  DEFAULT_DAILY_TARGETS,
  resolveDailyPlanForDate,
  type DailyPlanEntry,
  type DailyPlansByDate,
  type DailyTargetSettings,
} from "@/lib/dailyMetrics";

type ModalTab = "date" | "plan" | "targets";

interface PeProductOption {
  key: string;
  label: string;
}

interface DailyFilterModalProps {
  open: boolean;
  reportDate: string;
  settings: DailyTargetSettings;
  plansByDate: DailyPlansByDate;
  peProducts: PeProductOption[];
  sheetsConfigured: boolean;
  isSaving: boolean;
  onClose: () => void;
  onApply: (payload: {
    reportDate: string;
    planEntry: DailyPlanEntry;
    settings: DailyTargetSettings;
  }) => Promise<void> | void;
}

function formatWithCommas(value: string): string {
  const digits = value.replace(/[^\d]/g, "");
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function parseDigits(value: string): number {
  return Number(value.replace(/[^\d]/g, "")) || 0;
}

function shiftDateDays(iso: string, deltaDays: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return fmtDate(new Date());
  const next = new Date(y, m - 1, d + deltaDays);
  return fmtDate(next);
}

export default function DailyFilterModal({
  open,
  reportDate,
  settings,
  plansByDate,
  peProducts,
  sheetsConfigured,
  isSaving,
  onClose,
  onApply,
}: DailyFilterModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>("plan");
  const [draftDate, setDraftDate] = useState(reportDate);
  const [extraHolidaysText, setExtraHolidaysText] = useState("");
  const [taTotalTargetText, setTaTotalTargetText] = useState("185,000,000");

  // Plan Harian draft (per selected date)
  const [planTaDraft, setPlanTaDraft] = useState<Record<string, string>>({});
  const [planGdcRev, setPlanGdcRev] = useState("4,975,000");

  // Target Bulanan draft
  const [taTargetsDraft, setTaTargetsDraft] = useState<
    Array<{ salesKey: string; label: string; targetBulan: string }>
  >([]);
  const [peTargetsDraft, setPeTargetsDraft] = useState<
    Array<{ key: string; label: string; targetBulan: string }>
  >([]);
  const [gdcTargetBulan, setGdcTargetBulan] = useState("70,000,000");

  const wasOpenRef = useRef(false);

  const loadPlanDraftForDate = (
    targetIso: string,
    allPlans: DailyPlansByDate,
    cfg: DailyTargetSettings
  ) => {
    const resolved = resolveDailyPlanForDate(targetIso, allPlans, cfg);
    const nextTa: Record<string, string> = {};
    for (const t of cfg.ta) {
      const key = t.salesKey.trim().toUpperCase();
      nextTa[key] = formatWithCommas(String(resolved.ta[key] ?? t.planHarian));
    }
    setPlanTaDraft(nextTa);
    setPlanGdcRev(
      formatWithCommas(String(resolved.gdcPlan ?? cfg.gdc.planHarian))
    );
  };

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setDraftDate(reportDate);
      setExtraHolidaysText((settings.extraHolidays ?? []).join(", "));
      setTaTotalTargetText(
        settings.taTotalTargetOverride
          ? formatWithCommas(String(settings.taTotalTargetOverride))
          : ""
      );
      setTaTargetsDraft(
        settings.ta.map((t) => ({
          salesKey: t.salesKey,
          label: t.label,
          targetBulan: formatWithCommas(String(t.targetBulan || "")),
        }))
      );

      // Dynamic PE products from Google Sheets (fallback to stored keys if empty)
      const peList: PeProductOption[] =
        peProducts.length > 0
          ? peProducts
          : Object.keys(settings.peTargets).map((k) => ({ key: k, label: k }));

      setPeTargetsDraft(
        peList.map((p) => ({
          key: p.key,
          label: p.label,
          targetBulan: settings.peTargets[p.key]
            ? formatWithCommas(String(settings.peTargets[p.key]))
            : "",
        }))
      );

      setGdcTargetBulan(
        formatWithCommas(String(settings.gdc.targetBulan || ""))
      );
      loadPlanDraftForDate(reportDate, plansByDate, settings);
    }
    wasOpenRef.current = open;
  }, [open, reportDate, settings, plansByDate, peProducts]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSaving) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, isSaving, onClose]);

  const workingInfo = useMemo(() => {
    const [y, m, d] = draftDate.split("-").map(Number);
    if (!y || !m || !d) return { total: 26, remaining: 1, monthLabel: "" };
    const extras = extraHolidaysText
      .split(",")
      .map((s) => s.trim())
      .filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s));
    const monthLabel = new Intl.DateTimeFormat("id-ID", {
      month: "long",
      year: "numeric",
    }).format(new Date(y, m - 1, d));
    return {
      total: countWorkingDaysInMonth(y, m, extras),
      remaining: countRemainingWorkingDays(y, m, d, extras),
      monthLabel,
    };
  }, [draftDate, extraHolidaysText]);

  if (!open) return null;

  const handleDateChange = (nextIso: string) => {
    setDraftDate(nextIso);
    if (nextIso) {
      loadPlanDraftForDate(nextIso, plansByDate, settings);
    }
  };

  const handleCopyFromYesterday = () => {
    const yesterday = shiftDateDays(draftDate, -1);
    loadPlanDraftForDate(yesterday, plansByDate, settings);
  };

  const handleResetTargets = () => {
    setTaTotalTargetText(
      formatWithCommas(
        String(DEFAULT_DAILY_TARGETS.taTotalTargetOverride ?? 185_000_000)
      )
    );
    setTaTargetsDraft(
      DEFAULT_DAILY_TARGETS.ta.map((t) => ({
        salesKey: t.salesKey,
        label: t.label,
        targetBulan: formatWithCommas(String(t.targetBulan)),
      }))
    );
    setPeTargetsDraft((prev) =>
      prev.map((p) => ({
        ...p,
        targetBulan: DEFAULT_DAILY_TARGETS.peTargets[p.key]
          ? formatWithCommas(String(DEFAULT_DAILY_TARGETS.peTargets[p.key]))
          : "",
      }))
    );
    setGdcTargetBulan(
      formatWithCommas(String(DEFAULT_DAILY_TARGETS.gdc.targetBulan))
    );
  };

  const handleSave = () => {
    const parsedExtraHolidays = extraHolidaysText
      .split(",")
      .map((s) => s.trim())
      .filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s));
    const taOverride = parseDigits(taTotalTargetText);

    const nextPlanTa: Record<string, number> = {};
    for (const row of taTargetsDraft) {
      const key = row.salesKey.trim().toUpperCase();
      nextPlanTa[key] = parseDigits(planTaDraft[key] ?? "0");
    }

    const planEntry: DailyPlanEntry = {
      ta: nextPlanTa,
      gdcPlan: parseDigits(planGdcRev),
    };

    const nextPeTargets: Record<string, number> = { ...settings.peTargets };
    for (const p of peTargetsDraft) {
      nextPeTargets[p.key] = parseDigits(p.targetBulan);
    }

    const nextSettings: DailyTargetSettings = {
      ta: taTargetsDraft.map((t) => {
        const key = t.salesKey.trim().toUpperCase();
        return {
          salesKey: t.salesKey,
          label: t.label,
          planHarian: nextPlanTa[key] ?? 0,
          targetBulan: parseDigits(t.targetBulan),
        };
      }),
      taTotalTargetOverride: taOverride > 0 ? taOverride : undefined,
      peTargets: nextPeTargets,
      gdc: {
        label: settings.gdc.label,
        planHarian: planEntry.gdcPlan,
        targetBulan: parseDigits(gdcTargetBulan),
      },
      extraHolidays: parsedExtraHolidays,
    };

    onApply({
      reportDate: draftDate || fmtDate(new Date()),
      planEntry,
      settings: nextSettings,
    });
  };

  const hasSavedPlanForDate = Boolean(plansByDate[draftDate]);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={() => {
        if (!isSaving) onClose();
      }}
    >
      <div
        className="modal modal-apple modal-daily-clean"
        role="dialog"
        aria-modal="true"
        aria-labelledby="daily-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <h2 id="daily-modal-title">Pengaturan Daily Report</h2>
            <p className="modal-caption">
              {formatReadableDate(draftDate)} · {workingInfo.remaining} dari{" "}
              {workingInfo.total} hari kerja tersisa
            </p>
          </div>
          <button
            type="button"
            className="btn-icon"
            aria-label="Tutup"
            onClick={onClose}
            disabled={isSaving}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Apple Segmented 3-Tab Switcher */}
        <div className="daily-modal-tabs-wrap">
          <div className="daily-modal-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "date"}
              className={`daily-tab-btn ${activeTab === "date" ? "is-active" : ""}`}
              onClick={() => setActiveTab("date")}
            >
              Tanggal
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "plan"}
              className={`daily-tab-btn ${activeTab === "plan" ? "is-active" : ""}`}
              onClick={() => setActiveTab("plan")}
            >
              Plan Harian
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "targets"}
              className={`daily-tab-btn ${activeTab === "targets" ? "is-active" : ""}`}
              onClick={() => setActiveTab("targets")}
            >
              Target Bulanan
            </button>
          </div>
        </div>

        <div className="modal-body daily-modal-body">
          {/* TAB 1: Tanggal & Hari Kerja */}
          {activeTab === "date" && (
            <div className="modal-section">
              <div className="modal-section-head">
                <p className="modal-sub">Tanggal Laporan</p>
                <div className="modal-quick-actions">
                  <button
                    type="button"
                    className="chip-btn"
                    onClick={() =>
                      handleDateChange(shiftDateDays(fmtDate(new Date()), -1))
                    }
                  >
                    Kemarin
                  </button>
                  <button
                    type="button"
                    className="chip-btn chip-btn-active"
                    onClick={() => handleDateChange(fmtDate(new Date()))}
                  >
                    Hari Ini
                  </button>
                </div>
              </div>

              <div className="field">
                <label htmlFor="daily-report-date">
                  Tanggal Result Hari Ini (MTD dihitung s/d H-1)
                </label>
                <input
                  id="daily-report-date"
                  type="date"
                  value={draftDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                />
              </div>

              <div className="daily-working-summary">
                <div>
                  <span className="daily-ws-label">Total Hari Kerja</span>
                  <strong className="daily-ws-val tnum">
                    {workingInfo.total} hari
                  </strong>
                </div>
                <div>
                  <span className="daily-ws-label">Hari Kerja Tersisa</span>
                  <strong className="daily-ws-val tnum">
                    {workingInfo.remaining} hari
                  </strong>
                </div>
              </div>

              <div className="field">
                <label htmlFor="daily-extra-holidays">
                  Libur Tambahan / Cuti Bersama (opsional)
                </label>
                <input
                  id="daily-extra-holidays"
                  type="text"
                  placeholder="YYYY-MM-DD, pisah koma (e.g. 2026-12-24)"
                  value={extraHolidaysText}
                  onChange={(e) => setExtraHolidaysText(e.target.value)}
                />
              </div>
            </div>
          )}

          {/* TAB 2: Plan Harian */}
          {activeTab === "plan" && (
            <div className="modal-section">
              <div className="modal-section-head">
                <div>
                  <p className="modal-sub">
                    Plan Harian · {formatReadableDate(draftDate)}
                  </p>
                  <p className="daily-sync-note">
                    {sheetsConfigured
                      ? hasSavedPlanForDate
                        ? "Tersinkron dengan Google Sheets"
                        : "Belum ada plan untuk tanggal ini (diisi dari histori terakhir)"
                      : "Tersimpan lokal (isi DAILY_PLAN_SCRIPT_URL untuk sinkron Google Sheets)"}
                  </p>
                </div>
                <button
                  type="button"
                  className="chip-btn"
                  onClick={handleCopyFromYesterday}
                >
                  Salin Kemarin
                </button>
              </div>

              <div className="daily-inline-list">
                {taTargetsDraft.map((row) => {
                  const key = row.salesKey.trim().toUpperCase();
                  return (
                    <div key={key} className="daily-inline-row">
                      <label htmlFor={`plan-ta-${key}`}>{row.label}</label>
                      <div className="daily-rp-input">
                        <span>Rp</span>
                        <input
                          id={`plan-ta-${key}`}
                          type="text"
                          inputMode="numeric"
                          className="tnum"
                          value={planTaDraft[key] ?? ""}
                          onChange={(e) => {
                            const val = formatWithCommas(e.target.value);
                            setPlanTaDraft((prev) => ({
                              ...prev,
                              [key]: val,
                            }));
                          }}
                        />
                      </div>
                    </div>
                  );
                })}

                <div className="daily-inline-row daily-inline-row-sep">
                  <label htmlFor="plan-gdc-rev">GDC Target Harian</label>
                  <div className="daily-rp-input">
                    <span>Rp</span>
                    <input
                      id="plan-gdc-rev"
                      type="text"
                      inputMode="numeric"
                      className="tnum"
                      placeholder="Otomatis"
                      value={planGdcRev}
                      onChange={(e) =>
                        setPlanGdcRev(formatWithCommas(e.target.value))
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Target Bulanan */}
          {activeTab === "targets" && (
            <div className="modal-section">
              <div className="modal-section-head">
                <p className="modal-sub">
                  Target Bulanan · {workingInfo.monthLabel}
                </p>
                <button
                  type="button"
                  className="chip-btn"
                  onClick={handleResetTargets}
                >
                  Reset Default
                </button>
              </div>

              <div className="daily-target-group">
                <p className="daily-group-caption">Closing TA</p>
                <div className="daily-inline-list">
                  {taTargetsDraft.map((row, idx) => (
                    <div key={row.salesKey} className="daily-inline-row">
                      <label htmlFor={`target-ta-${idx}`}>{row.label}</label>
                      <div className="daily-rp-input">
                        <span>Rp</span>
                        <input
                          id={`target-ta-${idx}`}
                          type="text"
                          inputMode="numeric"
                          className="tnum"
                          value={row.targetBulan}
                          onChange={(e) => {
                            const val = formatWithCommas(e.target.value);
                            setTaTargetsDraft((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, targetBulan: val }
                                  : item
                              )
                            );
                          }}
                        />
                      </div>
                    </div>
                  ))}
                  <div className="daily-inline-row daily-inline-row-sep">
                    <label htmlFor="ta-total-override">
                      Total Target TA (opsional)
                    </label>
                    <div className="daily-rp-input">
                      <span>Rp</span>
                      <input
                        id="ta-total-override"
                        type="text"
                        inputMode="numeric"
                        className="tnum"
                        placeholder="Otomatis"
                        value={taTotalTargetText}
                        onChange={(e) =>
                          setTaTotalTargetText(formatWithCommas(e.target.value))
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="daily-target-group">
                <p className="daily-group-caption">Closing PE</p>
                <div className="daily-inline-list">
                  {peTargetsDraft.length === 0 ? (
                    <p className="daily-sync-note" style={{ padding: "8px 0" }}>
                      Belum ada produk PE pada bulan ini.
                    </p>
                  ) : (
                    peTargetsDraft.map((row, idx) => (
                      <div key={row.key} className="daily-inline-row">
                        <label htmlFor={`target-pe-${idx}`}>{row.label}</label>
                        <div className="daily-rp-input">
                          <span>Rp</span>
                          <input
                            id={`target-pe-${idx}`}
                            type="text"
                            inputMode="numeric"
                            className="tnum"
                            placeholder="0"
                            value={row.targetBulan}
                            onChange={(e) => {
                              const val = formatWithCommas(e.target.value);
                              setPeTargetsDraft((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? { ...item, targetBulan: val }
                                    : item
                                )
                              );
                            }}
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="daily-target-group">
                <p className="daily-group-caption">Closing GDC Project</p>
                <div className="daily-inline-list">
                  <div className="daily-inline-row">
                    <label htmlFor="target-gdc-bulan">GDC Consultant</label>
                    <div className="daily-rp-input">
                      <span>Rp</span>
                      <input
                        id="target-gdc-bulan"
                        type="text"
                        inputMode="numeric"
                        className="tnum"
                        value={gdcTargetBulan}
                        onChange={(e) =>
                          setGdcTargetBulan(formatWithCommas(e.target.value))
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="modal-foot">
          <button
            type="button"
            className="btn"
            onClick={onClose}
            disabled={isSaving}
          >
            Batal
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSave}
            disabled={isSaving}
          >
            {isSaving ? "Menyimpan…" : "Simpan & Terapkan"}
          </button>
        </div>
      </div>
    </div>
  );
}
