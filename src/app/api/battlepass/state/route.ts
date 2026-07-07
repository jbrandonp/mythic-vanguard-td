// GET /api/battlepass/state — return battle pass config + claimed tiers
// POST /api/battlepass/claim — claim a tier reward
import { NextRequest } from "next/server";
import { requirePlayer } from "@/lib/api-auth";
import { db } from "@/lib/db";

// Battle pass: 50 tiers, 100 XP per tier
const BP_TIERS = 50;
const XP_PER_TIER = 100;

function tierReward(tier: number, premium: boolean) {
  // Free track: gold + essence
  // Premium track: gems + runes + select heroes
  if (!premium) {
    return {
      gold: 50 + tier * 10,
      essence: 20 + tier * 5,
      runestones: tier % 5 === 0 ? 30 : 0,
    };
  }
  // Premium
  if (tier === 10) return { gems: 200, heroId: "athena" };
  if (tier === 20) return { gems: 400, heroId: "spartan" };
  if (tier === 30) return { gems: 600, heroId: "voidcaller" };
  if (tier === 40) return { gems: 800, heroId: "medusa" };
  if (tier === 50) return { gems: 1500, heroId: "zeus" };
  return { gems: 100 + tier * 10, gold: 100 + tier * 20 };
}

export async function GET(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;

  const claims = await db.battlePassClaim.findMany({ where: { playerId: player.id } });
  const claimedTiers = {
    free: claims.filter((c) => c.track === "free").map((c) => c.tier),
    premium: claims.filter((c) => c.track === "premium").map((c) => c.tier),
  };

  const currentTier = Math.floor(player.battlePassXp / XP_PER_TIER);
  const xpInTier = player.battlePassXp % XP_PER_TIER;

  // Build reward table
  const rewards: Array<{ tier: number; free: any; premium: any }> = [];
  for (let t = 1; t <= BP_TIERS; t++) {
    rewards.push({
      tier: t,
      free: tierReward(t, false),
      premium: tierReward(t, true),
    });
  }

  return Response.json({
    owned: player.battlePassOwned,
    xp: player.battlePassXp,
    currentTier,
    xpInTier,
    xpPerTier: XP_PER_TIER,
    maxTier: BP_TIERS,
    claimedTiers,
    rewards,
    premiumCost: 9.99, // USD per season
  });
}

export async function POST(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;

  const body = await req.json().catch(() => ({}));
  const action = body.action; // "buy" | "claim"
  if (action === "buy") {
    if (player.battlePassOwned) return Response.json({ error: "Already owned" }, { status: 400 });
    // Mock — would integrate with Google Play Billing in production
    // For demo: require 1000 gems
    if (player.gems < 1000) {
      return Response.json({ error: "Insufficient gems (need 1000 to unlock premium with gems)", have: player.gems }, { status: 400 });
    }
    await db.$transaction([
      db.player.update({
        where: { id: player.id },
        data: { battlePassOwned: true, gems: { decrement: 1000 } },
      }),
      db.ledgerEntry.create({
        data: { playerId: player.id, currency: "gems", amount: -1000, source: "iap", refNote: "Battle Pass premium unlock" },
      }),
    ]);
    return Response.json({ success: true, owned: true });
  }

  if (action === "claim") {
    const tier = Number(body.tier);
    const track = body.track; // "free" | "premium"
    if (!tier || tier < 1 || tier > BP_TIERS) return Response.json({ error: "Invalid tier" }, { status: 400 });
    if (track !== "free" && track !== "premium") return Response.json({ error: "Invalid track" }, { status: 400 });
    if (track === "premium" && !player.battlePassOwned) {
      return Response.json({ error: "Premium track requires battle pass ownership" }, { status: 400 });
    }
    const currentTier = Math.floor(player.battlePassXp / XP_PER_TIER);
    if (tier > currentTier) return Response.json({ error: "Tier not yet reached" }, { status: 400 });

    // Check not already claimed
    const existing = await db.battlePassClaim.findUnique({
      where: { playerId_tier_track: { playerId: player.id, tier, track } },
    });
    if (existing) return Response.json({ error: "Already claimed" }, { status: 400 });

    const reward = tierReward(tier, track === "premium");
    const rewardJson = JSON.stringify(reward);

    // Grant rewards
    await db.$transaction(async (tx) => {
      const updates: any = {};
      if (reward.gold) updates.gold = { increment: reward.gold };
      if (reward.essence) updates.essenceShards = { increment: reward.essence };
      if (reward.runestones) updates.runestones = { increment: reward.runestones };
      if (reward.gems) updates.gems = { increment: reward.gems };
      if (Object.keys(updates).length > 0) {
        await tx.player.update({ where: { id: player.id }, data: updates });
      }
      if (reward.heroId) {
        const existingHero = await tx.heroInstance.findFirst({
          where: { playerId: player.id, heroTemplateId: reward.heroId },
        });
        if (!existingHero) {
          await tx.heroInstance.create({ data: { playerId: player.id, heroTemplateId: reward.heroId } });
        } else {
          await tx.player.update({
            where: { id: player.id },
            data: { essenceShards: { increment: 100 } },
          });
        }
      }
      await tx.battlePassClaim.create({
        data: { playerId: player.id, tier, track, rewardJson },
      });
    });

    return Response.json({ success: true, tier, track, reward });
  }

  return Response.json({ error: "Unknown action" }, { status: 400 });
}
