"use client";

import { formatIDR } from "@/lib/metrics";
import { formatQty } from "@/lib/bmiMetrics";
import type { BmiCategoryRow } from "@/lib/bmiMetrics";

interface BreakdownTableProps {
  title: string;
  totalLabel: string;
  totalRevenue: number;
  totalQty: number;
  items: BmiCategoryRow[];
  accent: "pe" | "nonta";
}

export default function BreakdownTable({
  title,
  totalLabel,
  totalRevenue,
  totalQty,
  items,
  accent,
}: BreakdownTableProps) {
  return (
    <section
      className={`bmi-card bmi-section-card ${
        accent === "pe" ? "bmi-card-pe" : "bmi-card-nonta"
      }`}
      aria-label={title}
    >
      <div className="bmi-section-head bmi-section-head-compact">
        <div className="bmi-title-row">
          <span
            className={`bmi-dot ${
              accent === "pe" ? "bmi-dot-pe" : "bmi-dot-nonta"
            }`}
            aria-hidden="true"
          />
          <h2>{title}</h2>
        </div>

        <div className="bmi-stat-chip">
          <span className="bmi-chip-label">{totalLabel}</span>
          <span className="bmi-chip-val tnum">{formatIDR(totalRevenue)}</span>
        </div>
      </div>

      <div className="table-wrap">
        <table className="bmi-table">
          <thead>
            <tr>
              <th>Keterangan</th>
              <th className="num">QTY</th>
              <th className="num">Revenue</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={3} className="empty-cell">
                  Belum ada data pada periode ini.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.keterangan}>
                  <td className="bmi-cell-product">{item.keterangan}</td>
                  <td className="num tnum">{formatQty(item.qty)}</td>
                  <td className="num tnum bmi-val-strong">
                    {formatIDR(item.revenue)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
          {items.length > 0 && (
            <tfoot>
              <tr className="bmi-total-row">
                <td>Total</td>
                <td className="num tnum">{formatQty(totalQty)}</td>
                <td className="num tnum">{formatIDR(totalRevenue)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </section>
  );
}
