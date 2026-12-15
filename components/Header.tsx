"use client";

import Image from "next/image";
import Link from "next/link";
import sopLogo from "@/assets/combine.jpeg";
import { formatDateRangeLabel } from "@/lib/dashboardConfig";
import type { DateRange } from "@/lib/types";

interface HeaderProps {
  title?: string;
  subtitle?: string;
  dateRange: DateRange | null;
  navHref: string;
  navLabel: string;
  onOpenFilter: () => void;
  onCapture: () => void;
  isCapturing: boolean;
  copied?: boolean;
  onCaptureLandscape?: () => void;
  isCapturingLandscape?: boolean;
  copiedLandscape?: boolean;
  variant?: "brand" | "apple";
}

export default function Header({
  title = "Sales Performance Report",
  subtitle = "PT Bhakti Manusia Indonesia",
  dateRange,
  navHref,
  navLabel,
  onOpenFilter,
  onCapture,
  isCapturing,
  copied = false,
  onCaptureLandscape,
  isCapturingLandscape = false,
  copiedLandscape = false,
  variant = "brand",
}: HeaderProps) {
  const periodLabel = formatDateRangeLabel(dateRange);

  return (
    <header className={`header ${variant === "apple" ? "header-apple" : ""}`}>
      <div className="container header-inner">
        {/* Left: logo + title */}
        <div className="header-left">
          <div className="logo">
            <Image
              src={sopLogo}
              alt="BMI & SOP Logo"
              width={40}
              height={40}
              className="logo-img"
              priority
            />
          </div>
          <div className="header-title">
            <h1>{title}</h1>
            <p className="header-sub">{subtitle}</p>
          </div>
        </div>

        {/* Right: compact period pill (export-safe), nav button, filter modal trigger, copy */}
        <div className="header-right">
          {/* Export-only plain-text date range */}
          <span className="date-range-text">{periodLabel}</span>

          <Link href={navHref} className="btn btn-nav">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
            </svg>
            {navLabel}
          </Link>

          <button
            type="button"
            className="btn btn-filter"
            onClick={onOpenFilter}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="4" y1="6" x2="20" y2="6" />
              <line x1="7" y1="12" x2="17" y2="12" />
              <line x1="10" y1="18" x2="14" y2="18" />
            </svg>
            <span>Filter</span>
            <span className="btn-period-badge tnum">{periodLabel}</span>
          </button>

          <button
            type="button"
            className="btn btn-copy"
            onClick={onCapture}
            disabled={isCapturing || isCapturingLandscape}
          >
            {copied ? (
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            ) : (
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                <circle cx="12" cy="13" r="4" />
              </svg>
            )}
            {isCapturing ? "Copying…" : copied ? "Copied" : "Copy"}
          </button>

          {onCaptureLandscape && (
            <button
              type="button"
              className="btn btn-copy-landscape"
              onClick={onCaptureLandscape}
              disabled={isCapturing || isCapturingLandscape}
            >
              {copiedLandscape ? (
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="2" y="4" width="20" height="14" rx="2" />
                  <line x1="8" y1="21" x2="16" y2="21" />
                  <line x1="12" y1="18" x2="12" y2="21" />
                </svg>
              )}
              {isCapturingLandscape
                ? "Copying…"
                : copiedLandscape
                  ? "Copied"
                  : "Copy Landscape"}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
