// GET /api/event/yggdrasil/state — return player's event progress
// POST /api/event/yggdrasil/claim — claim a reward tier
import { NextRequest } from "next/server";
import { requirePlayer } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { YGGDRASIL_EVENT_STAGES, YGGDRASIL_REWARD_TIERS } from "@/lib/campaign";

export async function GET(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;

  // Compute cleared stages by checking which event stages have been completed
  // (For demo, we track via a separate event-clear log if we had one.
  // For now, use the standard campaign complete endpoint — but event stages
  // award yggdrasilShards instead. So we track clears via ledger entries.)
  const ledgerEntries = await db.ledgerEntry.findMany({
    where: {
      playerId: player.id,
      source: "story",
      refNote: { contains: "Yggdrasil" },
    },
  });
  const clearedStageIds = new Set<number>();
  // Reconstruct via ledger refNotes (each event clear writes "Yggdrasil Rift N")
  // Actually our campaign complete writes "Stage {stageId}..." — so we need to
  // check if any of the event stage IDs appear in refNotes.
  for (const entry of ledgerEntries) {
    for (const stage of YGGDRASIL_EVENT_STAGES) {
      if (entry.refNote.includes(`Stage ${stage.id}`)) {
        clearedStageIds.add(stage.id);
      }
    }
  }

  // Determine which reward tiers are claimed
  const claimedTierLedger = await db.ledgerEntry.findMany({
    where: {
      playerId: player.id,
      source: "battle_pass", // reuse as event source
      refNote: { contains: "Yggdrasil tier" },
    },
  });
  const claimedTiers = new Set<number>();
  for (const e of claimedTierLedger) {
    const m = e.refNote.match(/tier (\d+)/);
    if (m) claimedTiers.add(parseInt(m[1]));
  }

  return Response.json({
    event_id: "yggdrasil_teaser",
    event_name: "Festival of Heavens: Yggdrasil Rift",
    description: "A Norse realm rift has opened in Aethermoor. Collect Yggdrasil Shards from special event stages and exchange them for exclusive rewards — including the Spirit Valkyrie, a teaser hero from the upcoming Norse Realm expansion.",
    shards: player.yggdrasilShards,
    stages: YGGDRASIL_EVENT_STAGES.map((s) => ({
      id: s.id,
      name: s.name,
      description: s.description,
      difficulty: s.difficulty,
      cleared: clearedStageIds.has(s.id),
      shard_reward: [80, 120, 180, 240, 500][s.stageInChapter - 1],
    })),
    reward_tiers: YGGDRASIL_REWARD_TIERS.map((t) => ({
      ...t,
      claimed: claimedTiers.has(t.tier),
      affordable: player.yggdrasilShards >= t.cost,
    })),
  });
}

export async function POST(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;

  const body = await req.json().catch(() => ({}));
  const tier = Number(body.reward_tier) || Number(body.tier);
  if (!tier) return Response.json({ error: "Missing reward_tier" }, { status: 400 });

  const tierDef = YGGDRASIL_REWARD_TIERS.find((t) => t.tier === tier);
  if (!tierDef) return Response.json({ error: "Invalid tier" }, { status: 400 });

  // Check not already claimed
  const existingClaim = await db.ledgerEntry.findFirst({
    where: {
      playerId: player.id,
      source: "battle_pass",
      refNote: `Yggdrasil tier ${tier}`,
    },
  });
  if (existingClaim) return Response.json({ error: "Already claimed" }, { status: 400 });

  // Check shard balance
  if (player.yggdrasilShards < tierDef.cost) {
    return Response.json({
      error: "Insufficient Yggdrasil Shards",
      needed: tierDef.cost,
      have: player.yggdrasilShards,
    }, { status: 400 });
  }

  // Grant rewards
  const r = tierDef.reward as any;
  await db.$transaction(async (tx) => {
    const updates: any = { yggdrasilShards: { decrement: tierDef.cost } };
    if (r.gold) updates.gold = { increment: r.gold };
    if (r.essence) updates.essenceShards = { increment: r.essence };
    if (r.runestones) updates.runestones = { increment: r.runestones };
    if (r.gems) updates.gems = { increment: r.gems };
    await tx.player.update({ where: { id: player.id }, data: updates });

    if (r.heroId) {
      const existing = await tx.heroInstance.findFirst({
        where: { playerId: player.id, heroTemplateId: r.heroId },
      });
      if (!existing) {
        await tx.heroInstance.create({ data: { playerId: player.id, heroTemplateId: r.heroId } });
      } else {
        // Already has the hero — refund as shards
        await tx.player.update({
          where: { id: player.id },
          data: { essenceShards: { increment: 200 } },
        });
      }
    }

    await tx.ledgerEntry.create({
      data: {
        playerId: player.id,
        currency: "gold",
        amount: r.gold || 0,
        source: "battle_pass",
        refNote: `Yggdrasil tier ${tier} - ${tierDef.label}`,
      },
    });
  });

  return Response.json({
    success: true,
    tier,
    reward: tierDef.reward,
    label: tierDef.label,
    newShardBalance: (player.yggdrasilShards - tierDef.cost),
  });
}
