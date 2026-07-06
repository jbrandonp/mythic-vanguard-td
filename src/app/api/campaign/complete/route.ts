// POST /api/campaign/complete
// Records a campaign stage completion and grants rewards.
// Validates: stage was actually completable (we trust client report for the demo,
// but in production this would validate against server-side replay).
// Also handles Yggdrasil event stages — grants Yggdrasil Shards instead of standard rewards.
import { NextRequest } from "next/server";
import { requirePlayer } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { getStage, YGGDRASIL_EVENT_STAGES } from "@/lib/campaign";

export async function POST(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;

  const body = await req.json().catch(() => ({}));
  const stageId = Number(body.stageId);
  if (!stageId) return Response.json({ error: "Missing stageId" }, { status: 400 });

  const stage = getStage(stageId);
  if (!stage) return Response.json({ error: "Stage not found" }, { status: 404 });

  // Detect Yggdrasil event stage (IDs 9101-9105)
  const isEventStage = stageId >= 9101 && stageId <= 9105;
  const eventIndex = isEventStage ? stageId - 9101 : -1;
  const shardRewards = [80, 120, 180, 240, 500];

  if (isEventStage) {
    // Event stage — grant Yggdrasil Shards (always, not just first clear — but reduced on repeat)
    // For simplicity: full reward first clear, 30% on repeat
    // Track first clear via ledger
    const previousCleared = await db.ledgerEntry.findFirst({
      where: {
        playerId: player.id,
        source: "story",
        refNote: { contains: `Stage ${stageId}` },
      },
    });
    const isFirstClear = !previousCleared;
    const shardReward = isFirstClear ? shardRewards[eventIndex] : Math.floor(shardRewards[eventIndex] * 0.3);
    const goldReward = isFirstClear ? stage.firstClearGold : Math.floor(stage.firstClearGold * 0.3);
    const essenceReward = isFirstClear ? stage.firstClearEssence : Math.floor(stage.firstClearEssence * 0.3);
    const xpReward = 80 + eventIndex * 20;

    await db.$transaction(async (tx) => {
      await tx.player.update({
        where: { id: player.id },
        data: {
          gold: { increment: goldReward },
          essenceShards: { increment: essenceReward },
          yggdrasilShards: { increment: shardReward },
          xp: { increment: xpReward },
        },
      });
      await tx.ledgerEntry.create({
        data: { playerId: player.id, currency: "gold", amount: goldReward, source: "story", refNote: `Stage ${stageId} ${isFirstClear ? "(first clear)" : ""}` },
      });
      await tx.ledgerEntry.create({
        data: { playerId: player.id, currency: "essence_shards", amount: essenceReward, source: "story", refNote: `Stage ${stageId} ${isFirstClear ? "(first clear)" : ""}` },
      });
      await tx.ledgerEntry.create({
        data: { playerId: player.id, currency: "gold", amount: 0, source: "battle_pass", refNote: `Yggdrasil stage ${stageId} cleared - ${shardReward} shards earned ${isFirstClear ? "(first clear)" : ""}` },
      });
    });

    return Response.json({
      success: true,
      stageId,
      isFirstClear,
      isEventStage: true,
      rewards: { gold: goldReward, essence: essenceReward, yggdrasil_shards: shardReward, xp: xpReward },
      newShardBalance: player.yggdrasilShards + shardReward,
    });
  }

  // Standard campaign stage
  // Must be unlocked
  if (stageId > player.campaignStage + 1) {
    return Response.json({ error: "Stage not unlocked yet" }, { status: 400 });
  }

  const isFirstClear = stageId > player.campaignStage;
  const goldReward = isFirstClear ? stage.firstClearGold : Math.floor(stage.firstClearGold * 0.3);
  const essenceReward = isFirstClear ? stage.firstClearEssence : Math.floor(stage.firstClearEssence * 0.3);
  const runestoneReward = isFirstClear ? stage.firstClearRunestone : 0;
  const xpReward = 50 + stage.chapter * 10;

  await db.$transaction(async (tx) => {
    await tx.player.update({
      where: { id: player.id },
      data: {
        gold: { increment: goldReward },
        essenceShards: { increment: essenceReward },
        runestones: { increment: runestoneReward },
        xp: { increment: xpReward },
        campaignStage: isFirstClear ? Math.max(player.campaignStage, stageId) : player.campaignStage,
      },
    });
    await tx.ledgerEntry.create({
      data: { playerId: player.id, currency: "gold", amount: goldReward, source: "story", refNote: `Stage ${stageId} ${isFirstClear ? "(first clear)" : ""}` },
    });
    await tx.ledgerEntry.create({
      data: { playerId: player.id, currency: "essence_shards", amount: essenceReward, source: "story", refNote: `Stage ${stageId} ${isFirstClear ? "(first clear)" : ""}` },
    });
    if (runestoneReward > 0) {
      await tx.ledgerEntry.create({
        data: { playerId: player.id, currency: "runestones", amount: runestoneReward, source: "story", refNote: `Stage ${stageId} (first clear)` },
      });
    }
  });

  // Level up check (simple curve)
  let levelUps = 0;
  const updated = await db.player.findUnique({ where: { id: player.id } });
  if (updated) {
    let xp = updated.xp;
    let level = updated.level;
    while (xp >= level * 200) {
      xp -= level * 200;
      level += 1;
      levelUps += 1;
    }
    if (levelUps > 0) {
      await db.player.update({ where: { id: player.id }, data: { xp, level } });
    }
  }

  return Response.json({
    success: true,
    stageId,
    isFirstClear,
    rewards: { gold: goldReward, essence: essenceReward, runestones: runestoneReward, xp: xpReward },
    levelUps,
    newStage: Math.max(player.campaignStage, isFirstClear ? stageId : player.campaignStage),
  });
}
