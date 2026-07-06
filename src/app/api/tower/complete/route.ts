// POST /api/tower/complete — record a tower climb clear
import { NextRequest } from "next/server";
import { requirePlayer } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { buildTowerClimbFloor } from "@/lib/modes";

export async function POST(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;

  const body = await req.json().catch(() => ({}));
  const floor = Number(body.floor);
  if (!floor) return Response.json({ error: "Missing floor" }, { status: 400 });

  const f = buildTowerClimbFloor(floor);
  const isFirstClear = floor > player.towerClimbFloor;

  await db.$transaction([
    db.player.update({
      where: { id: player.id },
      data: {
        gold: { increment: f.rewardGold },
        essenceShards: { increment: f.rewardEssence },
        runestones: { increment: f.rewardRunestone },
        towerClimbFloor: isFirstClear ? floor : player.towerClimbFloor,
      },
    }),
    db.towerClimbRecord.create({ data: { playerId: player.id, floor } }),
    db.ledgerEntry.create({
      data: { playerId: player.id, currency: "gold", amount: f.rewardGold, source: "tower_climb", refNote: `Floor ${floor}` },
    }),
    db.ledgerEntry.create({
      data: { playerId: player.id, currency: "essence_shards", amount: f.rewardEssence, source: "tower_climb", refNote: `Floor ${floor}` },
    }),
    ...(f.rewardRunestone > 0 ? [
      db.ledgerEntry.create({
        data: { playerId: player.id, currency: "runestones", amount: f.rewardRunestone, source: "tower_climb", refNote: `Floor ${floor}` },
      }),
    ] : []),
  ]);

  return Response.json({
    success: true,
    floor,
    isFirstClear,
    rewards: { gold: f.rewardGold, essence: f.rewardEssence, runestones: f.rewardRunestone },
    newHighestFloor: isFirstClear ? floor : player.towerClimbFloor,
  });
}
