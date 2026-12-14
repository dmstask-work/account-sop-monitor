"use client";

import { formatIDR } from "@/lib/metrics";
import { formatPercent2 } from "@/lib/bmiMetrics";
import { formatReadableDate } from "@/lib/dashboardConfig";
import type { DateRange } from "@/lib/types";

interface BmiSummaryProps {
  dateRange: DateRange | null;
  actualRevenue: number;
  targetRevenue: number;
  progressPercent: number;
  remainingPercent: number;
  gapToTarget: number;
  taTotalRevenue: number;
  peTotalRevenue: number;
  nonTaTotalRevenue: number;
}

export default function BmiSummary({
  dateRange,
  actualRevenue,
  targetRevenue,
  progressPercent,
  remainingPercent,
  gapToTarget,
  taTotalRevenue,
  peTotalRevenue,
  nonTaTotalRevenue,
}: BmiSummaryProps) {
  const clampedProgress = Math.min(100, Math.max(0, progressPercent));
  const isAchieved = progressPercent >= 100;

  return (
    <section className="bmi-summary" aria-label="Ringkasan Report BMI">
      {/* Main Hero Bento Card */}
      <div className="bmi-card bmi-hero">
        <div className="bmi-hero-top">
          <div>
            <p className="bmi-eyebrow">Actual Revenue</p>
            <p className="bmi-hero-value tnum">{formatIDR(actualRevenue)}</p>
          </div>

          <div className="bmi-period-pair">
            <div className="bmi-period-item">
              <span className="bmi-eyebrow">Tanggal Mulai</span>
              <span className="bmi-period-date tnum">
                {dateRange ? formatReadableDate(dateRange.start) : "Semua"}
              </span>
            </div>
            <span className="bmi-period-divider" aria-hidden="true" />
            <div className="bmi-period-item">
              <span className="bmi-eyebrow">Tanggal Selesai</span>
              <span className="bmi-period-date tnum">
                {dateRange ? formatReadableDate(dateRange.end) : "Semua"}
              </span>
            </div>
          </div>
        </div>

        {/* Progress Track */}
        <div className="bmi-progress-block">
          <div
            className="bmi-progress-track"
            role="progressbar"
            aria-valuenow={Number(clampedProgress.toFixed(2))}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={`bmi-progress-fill ${
                isAchieved ? "bmi-progress-fill-success" : ""
              }`}
              style={{ width: `${clampedProgress}%` }}
            />
          </div>
          <div className="bmi-progress-meta">
            <span className="tnum">
              Target Revenue: <strong>{formatIDR(targetRevenue)}</strong>
            </span>
            <span className="tnum">
              {isAchieved
                ? "Target tercapai"
                : `Sisa gap: ${formatIDR(gapToTarget)}`}
            </span>
          </div>
        </div>

        {/* Composition Strip: TA + PE + Non TA */}
        <div className="bmi-pillars">
          <div className="bmi-pillar">
            <span className="bmi-pillar-label">
              <span className="bmi-dot bmi-dot-ta" aria-hidden="true" />
              TA Overall
            </span>
            <span className="bmi-pillar-val tnum">
              {formatIDR(taTotalRevenue)}
            </span>
          </div>
          <div className="bmi-pillar">
            <span className="bmi-pillar-label">
              <span className="bmi-dot bmi-dot-pe" aria-hidden="true" />
              Partnership &amp; Event
            </span>
            <span className="bmi-pillar-val tnum">
              {formatIDR(peTotalRevenue)}
            </span>
          </div>
          <div className="bmi-pillar">
            <span className="bmi-pillar-label">
              <span className="bmi-dot bmi-dot-nonta" aria-hidden="true" />
              Non TA
            </span>
            <span className="bmi-pillar-val tnum">
              {formatIDR(nonTaTotalRevenue)}
            </span>
          </div>
        </div>
      </div>

      {/* Right Column: Progress & Remaining Bento Stack */}
      <div className="bmi-side-stack">
        <div className="bmi-card bmi-metric-card">
          <span className="bmi-eyebrow">Progress</span>
          <p
            className={`bmi-metric-value tnum ${
              isAchieved ? "bmi-val-success" : "bmi-val-accent"
            }`}
          >
            {formatPercent2(progressPercent)}
          </p>
          <p className="bmi-metric-sub tnum">
            dari target {formatIDR(targetRevenue)}
          </p>
        </div>

        <div className="bmi-card bmi-metric-card">
          <span className="bmi-eyebrow">Remaining</span>
          <p className="bmi-metric-value tnum">
            {formatPercent2(remainingPercent)}
          </p>
          <p className="bmi-metric-sub tnum">{formatIDR(gapToTarget)} tersisa</p>
        </div>
      </div>
    </section>
  );
}
