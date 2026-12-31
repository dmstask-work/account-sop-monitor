import { NextResponse } from "next/server";

const SCRIPT_URL = process.env.DAILY_PLAN_SCRIPT_URL;

export async function GET() {
  if (!SCRIPT_URL) {
    return NextResponse.json({
      ok: true,
      configured: false,
      plans: {},
    });
  }

  try {
    const res = await fetch(SCRIPT_URL, {
      method: "GET",
      cache: "no-store",
      redirect: "follow",
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    return NextResponse.json({
      ok: true,
      configured: true,
      plans: data?.plans ?? {},
    });
  } catch (err) {
    console.error("Failed to fetch daily plans from Google Sheets:", err);
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        plans: {},
        error: "Gagal memuat Plan Harian dari Google Sheets",
      },
      { status: 502 }
    );
  }
}

export async function POST(request: Request) {
  if (!SCRIPT_URL) {
    return NextResponse.json({
      ok: true,
      configured: false,
      savedToSheet: false,
    });
  }

  try {
    const body = await request.json();
    const res = await fetch(SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body),
      redirect: "follow",
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    return NextResponse.json({
      ok: Boolean(data?.ok ?? true),
      configured: true,
      savedToSheet: Boolean(data?.ok ?? true),
      error: data?.error,
    });
  } catch (err) {
    console.error("Failed to save daily plan to Google Sheets:", err);
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        savedToSheet: false,
        error: "Gagal menyimpan Plan Harian ke Google Sheets",
      },
      { status: 502 }
    );
  }
}
