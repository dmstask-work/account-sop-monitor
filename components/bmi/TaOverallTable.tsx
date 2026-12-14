"use client";

import { useMemo, useState } from "react";
import { formatIDR, formatNumber } from "@/lib/metrics";
import type { TaProductRow } from "@/lib/bmiMetrics";

interface TaOverallTableProps {
  products: TaProductRow[];
  totalRevenue: number;
  totalSessions: number;
  newSessions: number;
  newRevenue: number;
  maintSessions: number;
  maintRevenue: number;
}

export default function TaOverallTable({
  products,
  totalRevenue,
  totalSessions,
  newSessions,
  newRevenue,
  maintSessions,
  maintRevenue,
}: TaOverallTableProps) {
  const [viewMode, setViewMode] = useState<"active" | "all">("all");

  const visibleProducts = useMemo(() => {
    if (viewMode === "all") return products;
    return products.filter((p) => p.totalRev > 0 || p.totalSesi > 0);
  }, [products, viewMode]);

  const activeCount = useMemo(
    () => products.filter((p) => p.totalRev > 0 || p.totalSesi > 0).length,
    [products]
  );

  return (
    <section
      className="bmi-card bmi-section-card bmi-card-ta"
      aria-label="TA Overall"
    >
      <div className="bmi-section-head">
        <div className="bmi-section-title-wrap">
          <div className="bmi-title-row">
            <span className="bmi-dot bmi-dot-ta" aria-hidden="true" />
            <h2>TA Overall</h2>
          </div>
          <p className="bmi-section-sub">
            Performa produk berdasarkan kategori New User dan Maintenance
          </p>
        </div>

        <div className="bmi-section-controls">
          <div className="bmi-stat-chips">
            <div className="bmi-stat-chip">
              <span className="bmi-chip-label">Total Revenue TA</span>
              <span className="bmi-chip-val tnum">
                {formatIDR(totalRevenue)}
              </span>
            </div>
            <div className="bmi-stat-chip">
              <span className="bmi-chip-label">Total Sesi</span>
              <span className="bmi-chip-val tnum">
                {formatNumber(totalSessions)}
              </span>
            </div>
          </div>

          <div
            className="bmi-segmented"
            role="tablist"
            aria-label="Filter tampilan produk TA"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "all"}
              className={`bmi-seg-btn ${viewMode === "all" ? "is-active" : ""}`}
              onClick={() => setViewMode("all")}
            >
              Semua ({products.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "active"}
              className={`bmi-seg-btn ${
                viewMode === "active" ? "is-active" : ""
              }`}
              onClick={() => setViewMode("active")}
            >
              Aktif ({activeCount})
            </button>
          </div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="bmi-table bmi-ta-table">
          <thead>
            <tr className="bmi-group-header">
              <th rowSpan={2} className="bmi-col-product">
                Produk
              </th>
              <th colSpan={2} className="bmi-group-th bmi-group-new">
                New User
              </th>
              <th colSpan={2} className="bmi-group-th bmi-group-maint">
                Maintenance
              </th>
            </tr>
            <tr className="bmi-sub-header">
              <th className="num bmi-col-sesi bmi-group-start">Sesi</th>
              <th className="num bmi-col-rev">Rev</th>
              <th className="num bmi-col-sesi bmi-group-start">Sesi</th>
              <th className="num bmi-col-rev">Rev</th>
            </tr>
          </thead>
          <tbody>
            {visibleProducts.length === 0 ? (
              <tr>
                <td colSpan={5} className="empty-cell">
                  Belum ada data TA pada periode ini.
                </td>
              </tr>
            ) : (
              visibleProducts.map((row) => {
                const isInactive = row.totalRev === 0 && row.totalSesi === 0;
                return (
                  <tr
                    key={row.product}
                    className={isInactive ? "bmi-row-zero" : ""}
                  >
                    <td className="bmi-cell-product">{row.product}</td>
                    <td
                      className={`num tnum bmi-group-start ${
                        row.newSesi === 0 ? "bmi-zero" : ""
                      }`}
                    >
                      {formatNumber(row.newSesi)}
                    </td>
                    <td
                      className={`num tnum ${
                        row.newRev === 0 ? "bmi-zero" : "bmi-val-strong"
                      }`}
                    >
                      {formatIDR(row.newRev)}
                    </td>
                    <td
                      className={`num tnum bmi-group-start ${
                        row.maintSesi === 0 ? "bmi-zero" : ""
                      }`}
                    >
                      {formatNumber(row.maintSesi)}
                    </td>
                    <td
                      className={`num tnum ${
                        row.maintRev === 0 ? "bmi-zero" : "bmi-val-strong"
                      }`}
                    >
                      {formatIDR(row.maintRev)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          {visibleProducts.length > 0 && (
            <tfoot>
              <tr className="bmi-total-row">
                <td>Total</td>
                <td className="num tnum bmi-group-start">
                  {formatNumber(newSessions)}
                </td>
                <td className="num tnum">{formatIDR(newRevenue)}</td>
                <td className="num tnum bmi-group-start">
                  {formatNumber(maintSessions)}
                </td>
                <td className="num tnum">{formatIDR(maintRevenue)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </section>
  );
}
