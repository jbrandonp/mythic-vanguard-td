// POST /api/pvp/queue — matchmake against an AI squad scaled to player's rating
import { NextRequest } from "next/server";
import { requirePlayer } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { HEROES, HERO_BY_ID } from "@/lib/heroes";
import { computeSquadSnapshot, resolvePvPMatch, SquadSnapshot } from "@/lib/modes";

// Generate an AI opponent scaled to player's rating
function generateAIOpponent(playerRating: number): { heroIds: string[]; snapshot: SquadSnapshot; opponentName: string } {
  // Pick 5 heroes such that the resulting squad power roughly matches playerRating
  // Sort heroes by power
  const heroesByPower = [...HEROES].sort((a, b) => {
    const pa = (HERO_POWER_APPROX[a.id] || 500);
    const pb = (HERO_POWER_APPROX[b.id] || 500);
    return pb - pa;
  });

  // Target total power: roughly playerRating * 5 (since power is per-hero)
  const targetPower = playerRating * 5;

  // Try a few random selections biased by power
  let best: { heroIds: string[]; snapshot: SquadSnapshot; diff: number } | null = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    const picked: string[] = [];
    let totalPower = 0;
    // pick 5 heroes
    while (picked.length < 5) {
      // bias toward middle of pack
      const idx = Math.floor(Math.random() * HEROES.length);
      const hero = HEROES[idx];
      if (picked.includes(hero.id)) continue;
      picked.push(hero.id);
      totalPower += HERO_POWER_APPROX[hero.id] || 500;
    }
    const snapshot = computeSquadSnapshot(picked);
    const diff = Math.abs(snapshot.totalPower - targetPower);
    if (!best || diff < best.diff) {
      best = { heroIds: picked, snapshot, diff };
    }
  }

  const opponentNames = [
    "Strategos", "Dragon Sage", "Rift Walker", "Olympian", "Warden Prime",
    "Frostborn", "Ember Knight", "Aether Lord", "Shadow Sage", "Celestial Guard",
  ];
  return {
    heroIds: best!.heroIds,
    snapshot: best!.snapshot,
    opponentName: opponentNames[Math.floor(Math.random() * opponentNames.length)],
  };
}

const HERO_POWER_APPROX: Record<string, number> = Object.fromEntries(
  HEROES.map((h) => {
    // rough power approximation
    const rarityMult = h.rarity === "legendary" ? 1.0 : h.rarity === "epic" ? 0.85 : h.rarity === "rare" ? 0.7 : 0.55;
    const stat = (h.hp * 0.4 + h.damage * 4 + h.attackRange * 1.5 + h.attackSpeed * 80) * rarityMult;
    return [h.id, Math.round(stat)];
  }),
);

export async function POST(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;

  const body = await req.json().catch(() => ({}));
  const squadHeroIds: string[] = body.squadHeroIds || [];
  if (squadHeroIds.length !== 5) {
    return Response.json({ error: "PvP squad must have 5 heroes", count: squadHeroIds.length }, { status: 400 });
  }
  // Validate ownership
  for (const hid of squadHeroIds) {
    const owned = player.heroInstances.find((h) => h.heroTemplateId === hid);
    if (!owned) return Response.json({ error: `Hero not owned: ${hid}` }, { status: 400 });
  }

  const playerSnapshot = computeSquadSnapshot(squadHeroIds);
  const opponent = generateAIOpponent(player.rankedRating);
  const result = resolvePvPMatch(playerSnapshot, opponent.snapshot);

  const playerWon = result.winner === "A";
  const ratingDelta = playerWon ? Math.abs(result.ratingDelta) : -Math.abs(result.ratingDelta);
  const xpReward = 30;
  const goldReward = playerWon ? 80 : 25;
  const essenceReward = playerWon ? 25 : 8;

  await db.$transaction([
    db.player.update({
      where: { id: player.id },
      data: {
        rankedRating: Math.max(0, player.rankedRating + ratingDelta),
        pvpWins: playerWon ? { increment: 1 } : player.pvpWins,
        pvpLosses: !playerWon ? { increment: 1 } : player.pvpLosses,
        gold: { increment: goldReward },
        essenceShards: { increment: essenceReward },
        xp: { increment: xpReward },
      },
    }),
    db.match.create({
      data: {
        playerAId: player.id,
        playerBId: player.id, // self-reference for AI matches (could be a dedicated AI player in production)
        squadAJson: JSON.stringify(squadHeroIds),
        squadBJson: JSON.stringify(opponent.heroIds),
        winnerId: playerWon ? player.id : null,
        scoreA: result.scoreA,
        scoreB: result.scoreB,
        ratingDeltaA: ratingDelta,
        status: "completed",
        completedAt: new Date(),
      },
    }),
    db.ledgerEntry.create({
      data: { playerId: player.id, currency: "gold", amount: goldReward, source: "ranked_ladder", refNote: playerWon ? "PvP win" : "PvP loss" },
    }),
    db.ledgerEntry.create({
      data: { playerId: player.id, currency: "essence_shards", amount: essenceReward, source: "ranked_ladder", refNote: playerWon ? "PvP win" : "PvP loss" },
    }),
  ]);

  // Refresh player
  const updated = await db.player.findUnique({ where: { id: player.id } });

  return Response.json({
    success: true,
    playerWon,
    opponentName: opponent.opponentName,
    opponentHeroes: opponent.heroIds.map((id) => HERO_BY_ID[id]?.name || id),
    scoreA: result.scoreA,
    scoreB: result.scoreB,
    ratingDelta,
    newRating: updated?.rankedRating,
    newPvpRecord: { wins: updated?.pvpWins, losses: updated?.pvpLosses },
    rewards: { gold: goldReward, essence: essenceReward, xp: xpReward },
  });
}
