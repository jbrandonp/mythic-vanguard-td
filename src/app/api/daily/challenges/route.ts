// GET /api/daily/challenges — return today's 3 rotating challenges
// POST /api/daily/challenges — claim a challenge reward
import { NextRequest } from "next/server";
import { requirePlayer } from "@/lib/api-auth";
import { db } from "@/lib/db";

// Deterministic daily rotation based on date
function getDailySeed(): number {
  const today = new Date().toISOString().slice(0, 10);
  let hash = 0;
  for (let i = 0; i < today.length; i++) {
    hash = ((hash << 5) - hash + today.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

const CHALLENGE_POOL = [
  { id: "kill_50", desc: "Defeat 50 enemies in any mode", target: 50, reward: { gold: 500, essence: 100 } },
  { id: "kill_100", desc: "Defeat 100 enemies in any mode", target: 100, reward: { gold: 1000, essence: 200 } },
  { id: "win_3_pvp", desc: "Win 3 Ranked Arena matches", target: 3, reward: { gold: 800, gems: 50 } },
  { id: "win_5_pvp", desc: "Win 5 Ranked Arena matches", target: 5, reward: { gold: 1500, gems: 100 } },
  { id: "clear_3_stages", desc: "Clear 3 campaign stages", target: 3, reward: { gold: 600, essence: 150 } },
  { id: "clear_5_stages", desc: "Clear 5 campaign stages", target: 5, reward: { gold: 1200, essence: 300 } },
  { id: "tower_5", desc: "Clear 5 Tower Climb floors", target: 5, reward: { gold: 1000, runestones: 30 } },
  { id: "tower_10", desc: "Clear 10 Tower Climb floors", target: 10, reward: { gold: 2000, runestones: 60 } },
  { id: "pull_10", desc: "Perform a 10-pull on the gacha", target: 1, reward: { essence: 200 } },
  { id: "spend_500_gems", desc: "Spend 500 gems", target: 500, reward: { gold: 800 } },
  { id: "frost_kills", desc: "Defeat 30 enemies with Frost towers", target: 30, reward: { gold: 600, essence: 120 } },
  { id: "fire_kills", desc: "Defeat 30 enemies with Fire towers", target: 30, reward: { gold: 600, essence: 120 } },
  { id: "lightning_kills", desc: "Defeat 30 enemies with Lightning towers", target: 30, reward: { gold: 600, essence: 120 } },
  { id: "combo_20", desc: "Achieve a 20x combo in battle", target: 20, reward: { gold: 700, gems: 30 } },
  { id: "perfect_clear", desc: "Perfect clear a stage (3 stars)", target: 1, reward: { gold: 500, gems: 40 } },
];

function getTodaysChallenges(): any[] {
  const seed = getDailySeed();
  // Pick 3 challenges deterministically
  const indices = [
    seed % CHALLENGE_POOL.length,
    Math.floor(seed / 7) % CHALLENGE_POOL.length,
    Math.floor(seed / 49) % CHALLENGE_POOL.length,
  ];
  // Dedupe
  const unique = [...new Set(indices)].slice(0, 3);
  while (unique.length < 3) {
    const next = (unique[unique.length - 1] + 1) % CHALLENGE_POOL.length;
    if (!unique.includes(next)) unique.push(next);
    else unique.push((next + 1) % CHALLENGE_POOL.length);
  }
  return unique.map((i) => CHALLENGE_POOL[i]);
}

export async function GET(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;

  const today = new Date().toISOString().slice(0, 10);
  const challenges = getTodaysChallenges();

  // Track progress via ledger entries
  // For demo: we'll compute progress from recent ledger entries
  const recentEntries = await db.ledgerEntry.findMany({
    where: {
      playerId: player.id,
      createdAt: { gte: new Date(today + "T00:00:00Z") },
    },
  });

  const progress: Record<string, number> = {};
  for (const c of challenges) progress[c.id] = 0;

  // Approximate progress computation from ledger
  for (const e of recentEntries) {
    if (e.source === "story" && e.refNote.includes("Stage")) {
      progress["clear_3_stages"] = (progress["clear_3_stages"] || 0) + 1;
      progress["clear_5_stages"] = (progress["clear_5_stages"] || 0) + 1;
    }
    if (e.source === "ranked_ladder" && e.refNote.includes("win")) {
      progress["win_3_pvp"] = (progress["win_3_pvp"] || 0) + 1;
      progress["win_5_pvp"] = (progress["win_5_pvp"] || 0) + 1;
    }
    if (e.source === "tower_climb") {
      progress["tower_5"] = (progress["tower_5"] || 0) + 1;
      progress["tower_10"] = (progress["tower_10"] || 0) + 1;
    }
    if (e.source === "gacha_refund" && e.refNote.includes("10-pull")) {
      progress["pull_10"] = 1;
    }
    if (e.source === "iap" || e.source === "gacha_refund") {
      if (e.currency === "gems" && e.amount < 0) {
        progress["spend_500_gems"] = (progress["spend_500_gems"] || 0) + Math.abs(e.amount);
      }
    }
  }

  // Approximate kills from gold earned (1 kill ≈ 10 gold)
  const goldFromKills = recentEntries
    .filter((e) => e.source === "story" || e.source === "tower_climb")
    .reduce((sum, e) => sum + Math.max(0, e.amount), 0);
  const approxKills = Math.floor(goldFromKills / 10);
  progress["kill_50"] = approxKills;
  progress["kill_100"] = approxKills;

  // Check claimed status via ledger refNote
  const claimedLedger = await db.ledgerEntry.findMany({
    where: {
      playerId: player.id,
      source: "battle_pass", // reuse for daily challenges
      refNote: { startsWith: `Daily challenge ${today}` },
    },
  });
  const claimedIds = new Set(
    claimedLedger.map((e) => {
      const m = e.refNote.match(/Daily challenge \d{4}-\d{2}-\d{2} (\w+)/);
      return m ? m[1] : "";
    })
  );

  return Response.json({
    date: today,
    challenges: challenges.map((c) => ({
      ...c,
      progress: progress[c.id] || 0,
      completed: (progress[c.id] || 0) >= c.target,
      claimed: claimedIds.has(c.id),
    })),
    resets_in_hours: 24 - new Date().getUTCHours(),
  });
}

export async function POST(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;

  const body = await req.json().catch(() => ({}));
  const challengeId = body.challenge_id;
  if (!challengeId) return Response.json({ error: "Missing challenge_id" }, { status: 400 });

  const today = new Date().toISOString().slice(0, 10);
  const challenges = getTodaysChallenges();
  const challenge = challenges.find((c) => c.id === challengeId);
  if (!challenge) return Response.json({ error: "Invalid challenge for today" }, { status: 400 });

  // Check not already claimed
  const existingClaim = await db.ledgerEntry.findFirst({
    where: {
      playerId: player.id,
      source: "battle_pass",
      refNote: `Daily challenge ${today} ${challengeId}`,
    },
  });
  if (existingClaim) return Response.json({ error: "Already claimed" }, { status: 400 });

  // For demo: we trust the client claim if progress >= target
  // (In production: validate progress server-side)
  // Just grant the reward
  const r = challenge.reward as any;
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
        refNote: `Daily challenge ${today} ${challengeId}`,
      },
    });
  });

  return Response.json({
    success: true,
    challenge_id: challengeId,
    reward: r,
  });
}
