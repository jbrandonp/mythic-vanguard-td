// POST /api/tower/complete — record a tower climb clear
// Includes anti-cheat validation: impossible-time detection
import { NextRequest } from "next/server";
import { requirePlayer } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { buildTowerClimbFloor } from "@/lib/modes";

export async function POST(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;

  const body = await req.json().catch(() => ({}));
  const floor = Number(body.floor);
  const duration = Number(body.duration_seconds) || 0;
  if (!floor) return Response.json({ error: "Missing floor" }, { status: 400 });

  // === Anti-cheat: impossible-time detection ===
  // Minimum possible time for a floor clear is roughly:
  //   wave.delay (2s) + (enemiesPerWave * spawnInterval) + time-for-enemies-to-traverse-path
  // For floor N: spawnInterval = max(0.3, 1.0 - N*0.02), enemies = 8 + N*2
  // Path traversal at base speed ~50 normalized units/sec, path length ~2.5 normalized = ~50s
  // So absolute minimum is ~15s for low floors, scaling down slightly
  const f = buildTowerClimbFloor(floor);
  const minEnemiesTime = f.enemiesPerWave * f.spawnInterval;
  const minPathTime = 30; // conservative floor for path traversal
  const minReasonableDuration = minEnemiesTime + minPathTime;

  if (duration > 0 && duration < minReasonableDuration * 0.5) {
    // Flag account for audit, rollback reward
    console.warn(`[ANTI-CHEAT] player=${player.id} floor=${floor} duration=${duration}s < min ${minReasonableDuration * 0.5}s — flagged`);
    return Response.json({
      status: "error",
      message: "Score validation failed: duration too short for floor.",
      flagged: true,
    }, { status: 400 });
  }

  // Floor must be sequential
  if (floor > player.towerClimbFloor + 1) {
    return Response.json({ error: "Floor not unlocked" }, { status: 400 });
  }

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
      data: { playerId: player.id, currency: "gold", amount: f.rewardGold, source: "tower_climb", refNote: `Floor ${floor} (${duration}s)` },
    }),
    db.ledgerEntry.create({
      data: { playerId: player.id, currency: "essence_shards", amount: f.rewardEssence, source: "tower_climb", refNote: `Floor ${floor} (${duration}s)` },
    }),
    ...(f.rewardRunestone > 0 ? [
      db.ledgerEntry.create({
        data: { playerId: player.id, currency: "runestones", amount: f.rewardRunestone, source: "tower_climb", refNote: `Floor ${floor} (${duration}s)` },
      }),
    ] : []),
  ]);

  return Response.json({
    success: true,
    floor,
    isFirstClear,
    duration,
    rewards: { gold: f.rewardGold, essence: f.rewardEssence, runestones: f.rewardRunestone },
    newHighestFloor: isFirstClear ? floor : player.towerClimbFloor,
  });
}
