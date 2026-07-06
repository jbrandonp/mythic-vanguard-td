// GET /api/config — Live Ops remote config endpoint
// Returns gacha rates, feature flags, current event, hero balance overrides.
// Per the production spec: this allows content pushes without app-store resubmission.

import { NextRequest } from "next/server";

// In production this would be stored in DB / Redis / DynamoDB and editable via admin UI.
// For the demo we hold it in-memory but persist overrides via a JSON file on disk.
import { readFileSync, writeFileSync, existsSync } from "fs";
import path from "path";

const CONFIG_PATH = path.join(process.cwd(), "live-config.json");

const DEFAULT_CONFIG = {
  gacha_rates: {
    base: 0.025,
    soft_pity: 60,
    hard_pity: 75,
  },
  guilds_enabled: false, // Toggled true at Sprint 12 global launch
  current_event: {
    id: "yggdrasil_teaser",
    name: "Festival of Heavens: Yggdrasil Rift",
    description: "A Norse realm rift has opened in Aethermoor. Collect Yggdrasil Shards from special event stages and exchange them for exclusive rewards — including the Spirit Valkyrie, a teaser hero from the upcoming Norse Realm expansion.",
    start_date: "2026-07-07T00:00:00Z",
    end_date: "2026-07-28T00:00:00Z",
    currency_id: "yggdrasil_shards",
    banner_color: "#10B981",
  },
  maintenance_mode: false,
  maintenance_message: "",
  // HOTFIX: Address Zeus/Rune meta discovered in soft-launch telemetry (Sprint 11)
  hero_balance_overrides: {
    zeus: {
      base_damage_multiplier: 0.85, // 15% nerf to base lightning dmg
      rune_scaling_multiplier: 0.75, // 25% reduced effectiveness from Burst Runes
    },
    spartan: {
      base_damage_multiplier: 1.10, // 10% buff to underperforming starter tank
    },
    wukong: {
      base_damage_multiplier: 0.95, // 5% nerf — slight overtune from soft launch
    },
    medusa: {
      base_damage_multiplier: 1.05, // 5% buff — petrify underperforming at high ranks
    },
  },
  feature_flags: {
    battle_pass_active: true,
    tower_climb_active: true,
    pvp_active: true,
    inner_city_active: true,
    norse_event_active: true,
    guild_dungeons_active: false, // Post-launch content drop (Sprint 12)
  },
  version: "1.0.0",
  min_client_version: "1.0.0",
};

function loadConfig(): any {
  if (existsSync(CONFIG_PATH)) {
    try {
      const raw = readFileSync(CONFIG_PATH, "utf-8");
      return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
    } catch {
      return DEFAULT_CONFIG;
    }
  }
  return DEFAULT_CONFIG;
}

export async function GET() {
  const config = loadConfig();
  return Response.json({
    ...config,
    fetched_at: new Date().toISOString(),
  });
}

// POST /api/config — admin-only override (in production: requires admin auth)
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  // In production: verify admin token here
  // For demo: allow any authenticated caller to override
  const current = loadConfig();
  const next = { ...current, ...body };
  writeFileSync(CONFIG_PATH, JSON.stringify(next, null, 2));
  return Response.json({ success: true, config: next });
}

// Helper used by other endpoints — returns the current config synchronously
export function getConfig(): any {
  return loadConfig();
}

// Helper: get hero balance override for a hero id
export function getHeroBalanceOverride(heroId: string): { base_damage_multiplier?: number; rune_scaling_multiplier?: number } {
  const config = loadConfig();
  return (config.hero_balance_overrides || {})[heroId] || {};
}
