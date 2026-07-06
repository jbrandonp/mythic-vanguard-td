// POST /api/campaign/complete
// Records a campaign stage completion and grants rewards.
// Validates: stage was actually completable (we trust client report for the demo,
// but in production this would validate against server-side replay).
import { NextRequest } from "next/server";
import { requirePlayer } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { getStage } from "@/lib/campaign";

export async function POST(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;

  const body = await req.json().catch(() => ({}));
  const stageId = Number(body.stageId);
  if (!stageId) return Response.json({ error: "Missing stageId" }, { status: 400 });

  const stage = getStage(stageId);
  if (!stage) return Response.json({ error: "Stage not found" }, { status: 404 });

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
