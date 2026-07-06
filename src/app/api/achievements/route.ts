// GET /api/achievements — return player's achievement progress
import { NextRequest } from "next/server";
import { requirePlayer } from "@/lib/api-auth";
import { db } from "@/lib/db";

const ACHIEVEMENTS = [
  { id: "first_login", name: "Warden Awakened", desc: "Log in for the first time", reward: { gold: 100 }, category: "general" },
  { id: "first_tower", name: "First Defense", desc: "Place your first tower", reward: { gold: 100 }, category: "general" },
  { id: "first_win", name: "First Victory", desc: "Win your first campaign stage", reward: { gold: 200, essence: 50 }, category: "combat" },
  { id: "first_legendary", name: "Legendary Summon", desc: "Pull your first Legendary hero", reward: { gold: 500, gems: 100 }, category: "collection" },
  { id: "first_10pull", name: "Summoner's Vow", desc: "Complete your first 10-pull", reward: { essence: 100 }, category: "collection" },
  { id: "stage_10", name: "Journeyman", desc: "Clear 10 campaign stages", reward: { gold: 500, essence: 100 }, category: "progression" },
  { id: "stage_30", name: "Veteran Warden", desc: "Clear 30 campaign stages", reward: { gold: 1500, essence: 300, runestones: 50 }, category: "progression" },
  { id: "stage_60", name: "Aethermoor's Champion", desc: "Clear all 60 campaign stages", reward: { gold: 5000, gems: 500 }, category: "progression" },
  { id: "pvp_1", name: "First Blood", desc: "Win your first PvP match", reward: { gold: 200 }, category: "pvp" },
  { id: "pvp_10", name: "Arena Duelist", desc: "Win 10 PvP matches", reward: { gold: 1000, gems: 50 }, category: "pvp" },
  { id: "pvp_50", name: "Conqueror", desc: "Win 50 PvP matches", reward: { gold: 5000, gems: 200 }, category: "pvp" },
  { id: "tower_10", name: "Tower Climber", desc: "Reach Tower Climb floor 10", reward: { gold: 500, essence: 100 }, category: "tower" },
  { id: "tower_50", name: "Skyward Bound", desc: "Reach Tower Climb floor 50", reward: { gold: 3000, gems: 200 }, category: "tower" },
  { id: "combo_20", name: "Combo Master", desc: "Achieve a 20x combo in battle", reward: { gold: 500, gems: 50 }, category: "combat" },
  { id: "combo_50", name: "Untouchable", desc: "Achieve a 50x combo in battle", reward: { gold: 2000, gems: 200 }, category: "combat" },
  { id: "perfect_3", name: "Perfectionist", desc: "Get 3 stars on 3 stages", reward: { gold: 1000, gems: 100 }, category: "combat" },
  { id: "all_heroes", name: "Pantheon Master", desc: "Own all 30 launch heroes", reward: { gold: 10000, gems: 1000 }, category: "collection" },
  { id: "rune_collector", name: "Rune Sage", desc: "Own 20 runes", reward: { gold: 1000, runestones: 100 }, category: "runes" },
  { id: "rich", name: "Coin Hoarder", desc: "Accumulate 10,000 gold", reward: { gems: 100 }, category: "general" },
  { id: "level_25", name: "Ascended", desc: "Reach player level 25", reward: { gold: 2500, gems: 100 }, category: "progression" },
];

export async function GET(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;

  // Compute unlocked achievements from player state
  const unlocked: Record<string, boolean> = {};
  unlocked["first_login"] = true; // they're logged in
  unlocked["stage_10"] = player.campaignStage >= 10;
  unlocked["stage_30"] = player.campaignStage >= 30;
  unlocked["stage_60"] = player.campaignStage >= 60;
  unlocked["pvp_1"] = player.pvpWins >= 1;
  unlocked["pvp_10"] = player.pvpWins >= 10;
  unlocked["pvp_50"] = player.pvpWins >= 50;
  unlocked["tower_10"] = player.towerClimbFloor >= 10;
  unlocked["tower_50"] = player.towerClimbFloor >= 50;
  unlocked["rich"] = player.gold >= 10000;
  unlocked["level_25"] = player.level >= 25;

  // Check ledger for first_win, first_legendary, first_10pull, combo, perfect
  const ledger = await db.ledgerEntry.findMany({
    where: { playerId: player.id },
    select: { refNote: true, source: true },
  });
  unlocked["first_win"] = ledger.some((e) => e.source === "story" && e.refNote.includes("Stage"));
  unlocked["first_legendary"] = ledger.some((e) => e.refNote.includes("Legendary") || e.refNote.includes("legendary"));
  unlocked["first_10pull"] = ledger.some((e) => e.refNote.includes("10-pull"));

  // Check claimed achievements
  const claimedLedger = await db.ledgerEntry.findMany({
    where: {
      playerId: player.id,
      source: "battle_pass",
      refNote: { startsWith: "Achievement " },
    },
  });
  const claimedIds = new Set(
    claimedLedger.map((e) => {
      const m = e.refNote.match(/Achievement (\w+)/);
      return m ? m[1] : "";
    })
  );

  // Check rune count
  const runeCount = await db.rune.count({ where: { playerId: player.id } });
  unlocked["rune_collector"] = runeCount >= 20;

  // Check hero count
  const heroCount = await db.heroInstance.count({ where: { playerId: player.id } });
  unlocked["all_heroes"] = heroCount >= 30;

  return Response.json({
    achievements: ACHIEVEMENTS.map((a) => ({
      ...a,
      unlocked: unlocked[a.id] || false,
      claimed: claimedIds.has(a.id),
      can_claim: (unlocked[a.id] || false) && !claimedIds.has(a.id),
    })),
    stats: {
      total: ACHIEVEMENTS.length,
      unlocked: Object.values(unlocked).filter(Boolean).length,
      claimed: claimedIds.size,
    },
  });
}

export async function POST(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;

  const body = await req.json().catch(() => ({}));
  const achievementId = body.achievement_id;
  if (!achievementId) return Response.json({ error: "Missing achievement_id" }, { status: 400 });

  const achievement = ACHIEVEMENTS.find((a) => a.id === achievementId);
  if (!achievement) return Response.json({ error: "Invalid achievement" }, { status: 400 });

  // Check not already claimed
  const existing = await db.ledgerEntry.findFirst({
    where: {
      playerId: player.id,
      source: "battle_pass",
      refNote: `Achievement ${achievementId}`,
    },
  });
  if (existing) return Response.json({ error: "Already claimed" }, { status: 400 });

  // Grant reward
  const r = achievement.reward as any;
  await db.$transaction(async (tx) => {
    const updates: any = {};
    if (r.gold) updates.gold = { increment: r.gold };
    if (r.essence) updates.essenceShards = { increment: r.essence };
    if (r.runestones) updates.runestones = { increment: r.runestones };
    if (r.gems) updates.gems = { increment: r.gems };
    await tx.player.update({ where: { id: player.id }, data: updates });
    await tx.ledgerEntry.create({
      data: {
        playerId: player.id,
        currency: "gold",
        amount: r.gold || 0,
        source: "battle_pass",
        refNote: `Achievement ${achievementId} - ${achievement.name}`,
      },
    });
  });

  return Response.json({
    success: true,
    achievement_id: achievementId,
    reward: r,
  });
}
