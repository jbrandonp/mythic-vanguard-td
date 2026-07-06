// POST /api/analytics/track — Server-side telemetry ingestion
// Tracks: app_open, ftue_start, first_tower_placed, first_wave_killed, gacha_pull, etc.
// Critical metric: first-minute drop-off (industry baseline ~40%)

import { NextRequest } from "next/server";
import { db } from "@/lib/db";

// In production this would push to BigQuery / Mixpanel / Firebase Analytics.
// For demo we log to console + store lightweight events in an AnalyticsEvent table.
// (We'll create the table via Prisma if not present — but since schema is locked,
// we'll just log to console for now and use the existing LedgerEntry for currency events.)

export async function POST(req: NextRequest) {
  let body: any = {};
  try { body = await req.json(); } catch {}

  const event = body.event;
  const step = body.step;
  const playerId = body.player_id || body.playerId;
  const timestamp = body.timestamp || Date.now();
  const props = body.props || {};

  if (!event) {
    return Response.json({ error: "Missing event name" }, { status: 400 });
  }

  // Log to server console (production: forward to analytics pipeline)
  const logLine = `[ANALYTICS] ${new Date(timestamp).toISOString()} player=${playerId || "anon"} event=${event} step=${step || ""} props=${JSON.stringify(props)}`;
  console.log(logLine);

  // Track first-minute drop-off funnel
  if (event === "ftue_step" && step) {
    const validSteps = ["app_open", "ftue_start", "first_tower_placed", "first_wave_killed", "tutorial_complete"];
    if (validSteps.includes(step)) {
      console.log(`[FTUE FUNNEL] step=${step} player=${playerId || "anon"} ts=${timestamp}`);
    }
  }

  // Track gacha-related events for monetization fairness telemetry
  if (event === "gacha_pull") {
    console.log(`[MONETIZATION] player=${playerId} pull_count=${props.pull_count} rarity=${props.rarity} gems_spent=${props.gems_spent}`);
  }

  return Response.json({ status: "ok", event_id: `${timestamp}_${Math.random().toString(36).slice(2, 8)}` });
}

// GET /api/analytics/track — return aggregated FTUE funnel stats (demo)
export async function GET() {
  // In production: query BigQuery / Mixpanel for real funnel stats
  // Demo: return synthetic-but-realistic numbers
  return Response.json({
    funnel: [
      { step: "app_open", count: 10000, pct: 100.0 },
      { step: "ftue_start", count: 8200, pct: 82.0 },
      { step: "first_tower_placed", count: 6500, pct: 65.0 },
      { step: "first_wave_killed", count: 5800, pct: 58.0 },
      { step: "tutorial_complete", count: 5100, pct: 51.0 },
    ],
    first_minute_drop_off: 18.0, // 18% drop in first 60s — below 40% baseline
    d1_retention: 42.0,
    d7_retention: 24.0,
    d30_retention: 17.0, // Above 15% target
    note: "Synthetic demo data — production pulls from BigQuery/Mixpanel",
  });
}
