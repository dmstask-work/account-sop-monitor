"use client";

import { formatIDR, formatNumber } from "@/lib/metrics";
import {
  formatK,
  formatSignedK,
  type DailyPlanTier,
  type DailyReportMetrics,
} from "@/lib/dailyMetrics";

interface DailyClosingTablesProps {
  metrics: DailyReportMetrics;
}

function tierClass(tier: DailyPlanTier): string {
  if (tier === "hit") return "daily-cell-hit";
  if (tier === "mid") return "daily-cell-mid";
  if (tier === "low") return "daily-cell-low";
  return "";
}

export default function DailyClosingTables({
  metrics,
}: DailyClosingTablesProps) {
  const {
    formattedDateFull,
    monthName,
    totalWorkingDays,
    hariSisa,
    grandTodayRev,
    grandMtdRev,
    grandTargetBulan,
    taRows,
    taTotal,
    peRows,
    peTotal,
    gdcRow,
  } = metrics;

  const grandProgress =
    grandTargetBulan > 0 ? (grandMtdRev / grandTargetBulan) * 100 : 0;

  return (
    <div className="daily-stack">
      {/* Executive Summary Strip */}
      <section className="daily-summary-grid" aria-label="Ringkasan Daily Report">
        <div className="bmi-card daily-kpi-card">
          <span className="bmi-eyebrow">Tanggal Laporan</span>
          <p className="daily-kpi-date">{formattedDateFull}</p>
          <p className="daily-kpi-sub tnum">
            Sisa {hariSisa} dari {totalWorkingDays} hari kerja ({monthName})
          </p>
        </div>

        <div className="bmi-card daily-kpi-card">
          <span className="bmi-eyebrow">Result Hari Ini</span>
          <p className="daily-kpi-value tnum">{formatIDR(grandTodayRev)}</p>
          <p className="daily-kpi-sub tnum">
            TA + PE + GDC ({formatK(grandTodayRev, 1)} rb)
          </p>
        </div>

        <div className="bmi-card daily-kpi-card">
          <span className="bmi-eyebrow">MTD {monthName}</span>
          <p className="daily-kpi-value bmi-val-accent tnum">
            {formatIDR(grandMtdRev)}
          </p>
          <p className="daily-kpi-sub tnum">
            {grandProgress.toFixed(1)}% dari target bulanan
          </p>
        </div>

        <div className="bmi-card daily-kpi-card">
          <span className="bmi-eyebrow">Total Target {monthName}</span>
          <p className="daily-kpi-value tnum">{formatIDR(grandTargetBulan)}</p>
          <p className="daily-kpi-sub tnum">
            Sisa gap {formatIDR(Math.max(0, grandTargetBulan - grandMtdRev))}
          </p>
        </div>
      </section>

      {/* 1. Closing TA */}
      <section className="bmi-card bmi-section-card" aria-label="Closing TA">
        <div className="bmi-section-head">
          <div className="bmi-section-title-wrap">
            <div className="bmi-title-row">
              <span className="bmi-dot bmi-dot-ta" aria-hidden="true" />
              <h2>Closing TA</h2>
            </div>
          </div>

          <div className="bmi-stat-chips">
            <div className="bmi-stat-chip daily-chip-ta">
              <span className="bmi-chip-label">Hari Ini</span>
              <span className="bmi-chip-val tnum">
                {formatK(taTotal.todayRev, 1)}
              </span>
            </div>
            <div className="bmi-stat-chip daily-chip-neutral">
              <span className="bmi-chip-label">MTD {monthName}</span>
              <span className="bmi-chip-val tnum">
                {formatK(taTotal.mtdRev, 1)}
              </span>
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="bmi-table daily-table">
            <thead>
              <tr>
                <th rowSpan={2}>Sales</th>
                <th colSpan={2} className="bmi-group-th daily-group-blue">
                  Result Hari Ini
                </th>
                <th className="bmi-group-th daily-group-green">
                  Plan Revenue Harian
                </th>
                <th className="bmi-group-th daily-th-target">
                  Target {monthName}
                </th>
                <th className="bmi-group-th">MTD {monthName}</th>
                <th colSpan={2} className="bmi-group-th daily-group-amber">
                  GAP
                </th>
                <th rowSpan={2} className="num bmi-group-start">
                  Hari Sisa
                </th>
              </tr>
              <tr>
                <th className="num bmi-group-start">Sesi</th>
                <th className="num">Revenue</th>
                <th className="num bmi-group-start">Revenue</th>
                <th className="num bmi-group-start daily-th-target">Revenue</th>
                <th className="num bmi-group-start">Revenue</th>
                <th className="num bmi-group-start">Harian</th>
                <th className="num">Sampai Akhir Bulan</th>
              </tr>
            </thead>
            <tbody>
              {taRows.map((r) => {
                const resClass = tierClass(r.resultTier);
                return (
                  <tr key={r.salesKey}>
                    <td className="daily-cell-name">{r.label}</td>
                    <td
                      className={`num tnum bmi-group-start ${
                        resClass || (r.todaySesi === 0 ? "bmi-zero" : "")
                      }`}
                    >
                      {formatNumber(r.todaySesi)}
                    </td>
                    <td
                      className={`num tnum ${
                        resClass ||
                        (r.todayRev === 0 ? "bmi-zero" : "bmi-val-strong")
                      }`}
                    >
                      {formatK(r.todayRev, 0)}
                    </td>
                    <td className="num tnum bmi-group-start">
                      {formatK(r.planHarian, 0)}
                    </td>
                    <td className="num tnum bmi-group-start daily-cell-target">
                      {formatK(r.targetBulan, 0)}
                    </td>
                    <td className="num tnum bmi-group-start bmi-val-strong">
                      {formatK(r.mtdRev, 1)}
                    </td>
                    <td
                      className={`num tnum bmi-group-start ${
                        r.gapHarian < 0 ? "daily-neg" : "daily-pos"
                      }`}
                    >
                      {formatSignedK(r.gapHarian, 1)}
                    </td>
                    <td
                      className={`num tnum ${
                        r.gapAkhirBulan < 0 ? "daily-neg" : "daily-pos"
                      }`}
                    >
                      {r.gapAkhirBulan === 0
                        ? "0"
                        : formatK(r.gapAkhirBulan, 0)}
                    </td>
                    <td className="num tnum bmi-group-start">{r.hariSisa}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bmi-total-row">
                <td>Total</td>
                <td className="num tnum bmi-group-start">
                  {formatNumber(taTotal.todaySesi)}
                </td>
                <td className="num tnum">{formatK(taTotal.todayRev, 1)}</td>
                <td className="num tnum bmi-group-start">
                  {formatK(taTotal.planHarian, 0)}
                </td>
                <td className="num tnum bmi-group-start daily-cell-target">
                  {formatK(taTotal.targetBulan, 0)}
                </td>
                <td className="num tnum bmi-group-start">
                  {formatK(taTotal.mtdRev, 1)}
                </td>
                <td
                  className={`num tnum bmi-group-start ${
                    taTotal.gapHarian < 0 ? "daily-neg" : "daily-pos"
                  }`}
                >
                  {formatSignedK(taTotal.gapHarian, 1)}
                </td>
                <td
                  className={`num tnum ${
                    taTotal.gapAkhirBulan < 0 ? "daily-neg" : "daily-pos"
                  }`}
                >
                  {taTotal.gapAkhirBulan === 0
                    ? "0"
                    : formatK(taTotal.gapAkhirBulan, 0)}
                </td>
                <td className="num tnum bmi-group-start">{hariSisa}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* 2. Closing PE */}
      <section className="bmi-card bmi-section-card" aria-label="Closing PE">
        <div className="bmi-section-head">
          <div className="bmi-section-title-wrap">
            <div className="bmi-title-row">
              <span className="bmi-dot bmi-dot-pe" aria-hidden="true" />
              <h2>Closing PE</h2>
            </div>
          </div>

          <div className="bmi-stat-chips">
            <div className="bmi-stat-chip daily-chip-pe">
              <span className="bmi-chip-label">Hari Ini</span>
              <span className="bmi-chip-val tnum">
                {formatK(peTotal.todayRev, 0)}
              </span>
            </div>
            <div className="bmi-stat-chip daily-chip-neutral">
              <span className="bmi-chip-label">MTD {monthName}</span>
              <span className="bmi-chip-val tnum">
                {formatK(peTotal.mtdRev, 0)}
              </span>
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="bmi-table daily-table">
            <thead>
              <tr>
                <th rowSpan={2}>Program</th>
                <th colSpan={2} className="bmi-group-th daily-group-blue">
                  Result Hari Ini
                </th>
                <th className="bmi-group-th daily-group-blue">Target Harian</th>
                <th rowSpan={2} className="num bmi-group-start daily-th-target">
                  Target {monthName}
                </th>
                <th rowSpan={2} className="num bmi-group-start">
                  MTD {monthName}
                </th>
                <th colSpan={2} className="bmi-group-th daily-group-amber">
                  GAP
                </th>
                <th rowSpan={2} className="num bmi-group-start">
                  Hari Tersisa
                </th>
              </tr>
              <tr>
                <th className="num bmi-group-start">Sesi</th>
                <th className="num">Revenue</th>
                <th className="num bmi-group-start">Revenue</th>
                <th className="num bmi-group-start">Harian</th>
                <th className="num">Sampai Akhir Bulan</th>
              </tr>
            </thead>
            <tbody>
              {peRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="empty-cell">
                    Belum ada data PE pada bulan {monthName}.
                  </td>
                </tr>
              ) : (
                peRows.map((r) => {
                  const resClass = tierClass(r.resultTier);
                  return (
                    <tr key={r.key}>
                      <td className="daily-cell-name">{r.label}</td>
                      <td
                        className={`num tnum bmi-group-start ${
                          resClass || (r.todayItem === 0 ? "bmi-zero" : "")
                        }`}
                      >
                        {formatNumber(r.todayItem)}
                      </td>
                      <td
                        className={`num tnum ${
                          resClass ||
                          (r.todayRev === 0 ? "bmi-zero" : "bmi-val-strong")
                        }`}
                      >
                        {formatK(r.todayRev, 0)}
                      </td>
                      <td className="num tnum bmi-group-start">
                        {formatK(r.targetHarian, 0)}
                      </td>
                      <td className="num tnum bmi-group-start daily-cell-target">
                        {r.targetBulan === 0 ? "—" : formatK(r.targetBulan, 0)}
                      </td>
                      <td
                        className={`num tnum bmi-group-start ${
                          r.mtdRev === 0 ? "bmi-zero" : "bmi-val-strong"
                        }`}
                      >
                        {r.mtdRev === 0 ? "—" : formatK(r.mtdRev, 0)}
                      </td>
                      <td
                        className={`num tnum bmi-group-start ${
                          r.gapHarian < 0 ? "daily-neg" : "daily-pos"
                        }`}
                      >
                        {formatSignedK(r.gapHarian, 1)}
                      </td>
                      <td
                        className={`num tnum ${
                          r.gapAkhirBulan < 0 ? "daily-neg" : "daily-pos"
                        }`}
                      >
                        {r.gapAkhirBulan === 0
                          ? "0"
                          : formatK(r.gapAkhirBulan, 0)}
                      </td>
                      <td className="num tnum bmi-group-start">
                        {r.hariTersisa}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot>
              <tr className="bmi-total-row">
                <td>Total</td>
                <td className="num tnum bmi-group-start">
                  {peTotal.todayItem === 0
                    ? "—"
                    : formatNumber(peTotal.todayItem)}
                </td>
                <td className="num tnum">
                  {peTotal.todayRev === 0 ? "—" : formatK(peTotal.todayRev, 0)}
                </td>
                <td className="num tnum bmi-group-start">
                  {formatK(peTotal.targetHarian, 0)}
                </td>
                <td className="num tnum bmi-group-start daily-cell-target">
                  {formatK(peTotal.targetBulan, 0)}
                </td>
                <td className="num tnum bmi-group-start">
                  {formatK(peTotal.mtdRev, 0)}
                </td>
                <td
                  className={`num tnum bmi-group-start ${
                    peTotal.gapHarian < 0 ? "daily-neg" : "daily-pos"
                  }`}
                >
                  {formatSignedK(peTotal.gapHarian, 1)}
                </td>
                <td
                  className={`num tnum ${
                    peTotal.gapAkhirBulan < 0 ? "daily-neg" : "daily-pos"
                  }`}
                >
                  {peTotal.gapAkhirBulan === 0
                    ? "0"
                    : formatK(peTotal.gapAkhirBulan, 0)}
                </td>
                <td className="num tnum bmi-group-start">{hariSisa}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* 3. Closing GDC Project */}
      <section
        className="bmi-card bmi-section-card"
        aria-label="Closing GDC Project"
      >
        <div className="bmi-section-head">
          <div className="bmi-section-title-wrap">
            <div className="bmi-title-row">
              <span className="bmi-dot bmi-dot-nonta" aria-hidden="true" />
              <h2>Closing GDC Project</h2>
            </div>
          </div>

          <div className="bmi-stat-chips">
            <div className="bmi-stat-chip daily-chip-gdc">
              <span className="bmi-chip-label">Hari Ini</span>
              <span className="bmi-chip-val tnum">
                {formatK(gdcRow.todayRev, 1)}
              </span>
            </div>
            <div className="bmi-stat-chip daily-chip-neutral">
              <span className="bmi-chip-label">MTD {monthName}</span>
              <span className="bmi-chip-val tnum">
                {formatK(gdcRow.mtdRev, 1)}
              </span>
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="bmi-table daily-table">
            <thead>
              <tr>
                <th rowSpan={2}>Project</th>
                <th colSpan={2} className="bmi-group-th daily-group-blue">
                  Result Hari Ini
                </th>
                <th className="bmi-group-th daily-group-green">
                  Target Harian
                </th>
                <th className="bmi-group-th daily-group-blue">
                  GAP Target Harian
                </th>
                <th className="bmi-group-th daily-th-target">
                  Target {monthName}
                </th>
                <th className="bmi-group-th">MTD {monthName}</th>
                <th colSpan={2} className="bmi-group-th daily-group-amber">
                  GAP
                </th>
                <th rowSpan={2} className="num bmi-group-start">
                  Hari Sisa
                </th>
              </tr>
              <tr>
                <th className="num bmi-group-start">Sesi</th>
                <th className="num">Revenue</th>
                <th className="num bmi-group-start">Revenue</th>
                <th className="num bmi-group-start">Revenue</th>
                <th className="num bmi-group-start daily-th-target">Revenue</th>
                <th className="num bmi-group-start">Revenue</th>
                <th className="num bmi-group-start">Harian</th>
                <th className="num">Sampai Akhir Bulan</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="daily-cell-name">{gdcRow.label}</td>
                <td
                  className={`num tnum bmi-group-start ${
                    tierClass(gdcRow.resultTier) ||
                    (gdcRow.todayItem === 0 ? "bmi-zero" : "")
                  }`}
                >
                  {formatNumber(gdcRow.todayItem)}
                </td>
                <td
                  className={`num tnum ${
                    tierClass(gdcRow.resultTier) ||
                    (gdcRow.todayRev === 0 ? "bmi-zero" : "bmi-val-strong")
                  }`}
                >
                  {formatK(gdcRow.todayRev, 1)}
                </td>
                <td className="num tnum bmi-group-start">
                  {formatK(gdcRow.targetRevHarian, 0)}
                </td>
                <td
                  className={`num tnum bmi-group-start ${
                    gdcRow.gapRevHarian < 0 ? "daily-neg" : "daily-pos"
                  }`}
                >
                  {formatSignedK(gdcRow.gapRevHarian, 0)}
                </td>
                <td className="num tnum bmi-group-start daily-cell-target">
                  {formatK(gdcRow.targetBulan, 0)}
                </td>
                <td className="num tnum bmi-group-start bmi-val-strong">
                  {formatK(gdcRow.mtdRev, 1)}
                </td>
                <td
                  className={`num tnum bmi-group-start ${
                    gdcRow.gapHarian < 0 ? "daily-neg" : "daily-pos"
                  }`}
                >
                  {formatSignedK(gdcRow.gapHarian, 1)}
                </td>
                <td
                  className={`num tnum ${
                    gdcRow.gapAkhirBulan < 0 ? "daily-neg" : "daily-pos"
                  }`}
                >
                  {gdcRow.gapAkhirBulan === 0
                    ? "0"
                    : formatK(gdcRow.gapAkhirBulan, 0)}
                </td>
                <td className="num tnum bmi-group-start">{gdcRow.hariSisa}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
