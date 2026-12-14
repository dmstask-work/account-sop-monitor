"use client";

import { useEffect, useRef, useState } from "react";
import { currentMonthToDate } from "@/lib/dashboardConfig";
import type { DateRange } from "@/lib/types";

const EMPTY_SALES_TARGETS: Record<string, number> = {};
const EMPTY_SALES_NAMES: string[] = [];

interface FilterModalProps {
  open: boolean;
  dateRange: DateRange | null;
  globalTarget: number;
  salesTargets?: Record<string, number>;
  salesNames?: string[];
  showSalesTargets?: boolean;
  onClose: () => void;
  onApply: (payload: {
    dateRange: DateRange | null;
    globalTarget: number;
    salesTargets?: Record<string, number>;
  }) => void;
}

/** Insert a comma every 3 digits as the user types. */
function formatWithCommas(value: string): string {
  const digits = value.replace(/[^\d]/g, "");
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export default function FilterModal({
  open,
  dateRange,
  globalTarget,
  salesTargets = EMPTY_SALES_TARGETS,
  salesNames = EMPTY_SALES_NAMES,
  showSalesTargets = true,
  onClose,
  onApply,
}: FilterModalProps) {
  const [draftRange, setDraftRange] = useState<DateRange | null>(dateRange);
  const [global, setGlobal] = useState(
    formatWithCommas(String(globalTarget || ""))
  );
  const [perSales, setPerSales] = useState<Record<string, string>>({});
  const wasOpenRef = useRef(false);

  // Sync draft state only on the false -> true transition of `open`
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setDraftRange(dateRange);
      setGlobal(formatWithCommas(String(globalTarget || "")));
      const init: Record<string, string> = {};
      for (const name of salesNames) {
        init[name] = salesTargets[name]
          ? formatWithCommas(String(salesTargets[name]))
          : "";
      }
      setPerSales(init);
    }
    wasOpenRef.current = open;
  }, [open, dateRange, globalTarget, salesTargets, salesNames]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleApply = () => {
    const g = Number(global.replace(/[^\d]/g, "")) || 0;
    if (showSalesTargets) {
      const per: Record<string, number> = { ...salesTargets };
      for (const name of salesNames) {
        const v = Number(perSales[name]?.replace(/[^\d]/g, "")) || 0;
        if (v > 0) per[name] = v;
        else delete per[name];
      }
      onApply({ dateRange: draftRange, globalTarget: g, salesTargets: per });
    } else {
      onApply({ dateRange: draftRange, globalTarget: g });
    }
  };

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal modal-apple"
        role="dialog"
        aria-modal="true"
        aria-labelledby="filter-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <h2 id="filter-modal-title">Filter &amp; Target</h2>
            <p className="modal-caption">
              Atur rentang tanggal laporan dan target revenue
            </p>
          </div>
          <button
            type="button"
            className="btn-icon"
            aria-label="Tutup"
            onClick={onClose}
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

        <div className="modal-body">
          {/* Date Range Section */}
          <div className="modal-section">
            <div className="modal-section-head">
              <p className="modal-sub">Periode Tanggal</p>
              <div className="modal-quick-actions">
                <button
                  type="button"
                  className={`chip-btn ${draftRange !== null ? "chip-btn-subtle" : ""}`}
                  onClick={() => setDraftRange(currentMonthToDate())}
                >
                  Bulan Ini
                </button>
                <button
                  type="button"
                  className={`chip-btn ${draftRange === null ? "chip-btn-active" : ""}`}
                  onClick={() => setDraftRange(null)}
                >
                  Semua
                </button>
              </div>
            </div>

            <div className="modal-date-grid">
              <div className="field">
                <label htmlFor="modal-date-start">Tanggal Mulai</label>
                <input
                  id="modal-date-start"
                  type="date"
                  value={draftRange?.start ?? ""}
                  onChange={(e) => {
                    const start = e.target.value;
                    if (!start) {
                      setDraftRange(null);
                      return;
                    }
                    setDraftRange({
                      start,
                      end:
                        draftRange?.end && draftRange.end >= start
                          ? draftRange.end
                          : start,
                    });
                  }}
                />
              </div>

              <div className="field">
                <label htmlFor="modal-date-end">Tanggal Selesai</label>
                <input
                  id="modal-date-end"
                  type="date"
                  value={draftRange?.end ?? ""}
                  min={draftRange?.start}
                  onChange={(e) => {
                    const end = e.target.value;
                    if (!end) {
                      setDraftRange(null);
                      return;
                    }
                    setDraftRange({
                      start:
                        draftRange?.start && draftRange.start <= end
                          ? draftRange.start
                          : end,
                      end,
                    });
                  }}
                />
              </div>
            </div>
          </div>

          {/* Target Section */}
          <div className="modal-section modal-section-divider">
            <p className="modal-sub">Target Revenue</p>
            <div className="field">
              <label htmlFor="global-target">Global Revenue Target (Rp)</label>
              <input
                id="global-target"
                type="text"
                inputMode="numeric"
                placeholder="e.g. 320,000,000"
                value={global}
                onChange={(e) => setGlobal(formatWithCommas(e.target.value))}
              />
            </div>

            {showSalesTargets && salesNames.length > 0 && (
              <div className="modal-sales-targets">
                <p className="modal-sub-muted">
                  Per-salesperson targets (opsional)
                </p>
                <div className="modal-sales-grid">
                  {salesNames.map((name) => (
                    <div key={name} className="field">
                      <label htmlFor={`target-${name}`}>{name}</label>
                      <input
                        id={`target-${name}`}
                        type="text"
                        inputMode="numeric"
                        placeholder="Rp"
                        value={perSales[name] ?? ""}
                        onChange={(e) =>
                          setPerSales((prev) => ({
                            ...prev,
                            [name]: formatWithCommas(e.target.value),
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="modal-foot">
          <button type="button" className="btn" onClick={onClose}>
            Batal
          </button>
          <button type="button" className="btn btn-primary" onClick={handleApply}>
            Terapkan
          </button>
        </div>
      </div>
    </div>
  );
}
