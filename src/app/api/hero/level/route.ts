// POST /api/hero/level — level up a hero using essence shards
import { NextRequest } from "next/server";
import { requirePlayer } from "@/lib/api-auth";
import { db } from "@/lib/db";

const XP_PER_LEVEL = 100;
const SHARD_COST_PER_LEVEL: Record<number, number> = {
  // tier 1-10: 5 shards/level
  // 11-20: 10
  // 21-40: 20
  // 41-60: 40
  // 61+: 80
};

function costForLevel(currentLevel: number): number {
  if (currentLevel < 10) return 5;
  if (currentLevel < 20) return 10;
  if (currentLevel < 40) return 20;
  if (currentLevel < 60) return 40;
  return 80;
}

export async function POST(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;

  const body = await req.json().catch(() => ({}));
  const heroInstanceId = body.heroInstanceId;
  const levels = Number(body.levels) || 1;
  if (!heroInstanceId) return Response.json({ error: "Missing heroInstanceId" }, { status: 400 });

  const hero = player.heroInstances.find((h) => h.id === heroInstanceId);
  if (!hero) return Response.json({ error: "Hero not owned" }, { status: 404 });

  let totalShardCost = 0;
  let totalXpNeeded = 0;
  for (let i = 0; i < levels; i++) {
    totalShardCost += costForLevel(hero.level + i);
    totalXpNeeded += XP_PER_LEVEL;
  }

  if (player.essenceShards < totalShardCost) {
    return Response.json({ error: "Not enough essence shards", needed: totalShardCost, have: player.essenceShards }, { status: 400 });
  }

  await db.$transaction([
    db.player.update({
      where: { id: player.id },
      data: { essenceShards: { decrement: totalShardCost } },
    }),
    db.heroInstance.update({
      where: { id: heroInstanceId },
      data: {
        level: { increment: levels },
        xp: { increment: totalXpNeeded },
      },
    }),
    db.ledgerEntry.create({
      data: {
        playerId: player.id,
        currency: "essence_shards",
        amount: -totalShardCost,
        source: "story",
        refNote: `Hero level up ${hero.heroTemplateId} +${levels}`,
      },
    }),
  ]);

  const updated = await db.heroInstance.findUnique({ where: { id: heroInstanceId } });
  const updatedPlayer = await db.player.findUnique({ where: { id: player.id } });

  return Response.json({
    success: true,
    newLevel: updated?.level,
    newEssence: updatedPlayer?.essenceShards,
    spent: totalShardCost,
  });
}
