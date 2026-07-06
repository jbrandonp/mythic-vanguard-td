// POST /api/gacha/pull
// Server-authoritative gacha with pity:
//   - 2.5% base Legendary rate
//   - Soft pity starting at pull 60 (rising to ~25% by pull 74)
//   - Hard pity: guaranteed Legendary at pull 75
//   - 4 rarity tiers: common / rare / epic / legendary
//   - Cost: 100 gems per pull, 900 gems for 10-pull (10% discount)
//
// All rolls are server-side. Audit log written to GachaPull table.

import { NextRequest } from "next/server";
import { requirePlayer } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { HEROES } from "@/lib/heroes";

const BASE_LEGENDARY_RATE = 0.025;
const SOFT_PITY_START = 60;
const HARD_PITY = 75;
const SINGLE_PULL_COST = 100;
const TEN_PULL_COST = 900;

// Base rarity rates (before pity adjustment)
// legendary: 2.5%, epic: 17.5%, rare: 35%, common: 45%
const BASE_RATES = {
  legendary: 0.025,
  epic: 0.175,
  rare: 0.35,
  common: 0.45,
};

function rollRarity(pityCounterLegendary: number): "common" | "rare" | "epic" | "legendary" {
  // Apply soft pity: between pull 60 and 74, legendary rate ramps up
  let legendaryRate = BASE_RATES.legendary;
  if (pityCounterLegendary >= HARD_PITY - 1) {
    legendaryRate = 1.0; // hard pity
  } else if (pityCounterLegendary >= SOFT_PITY_START) {
    // Linear ramp from 2.5% at pull 60 to ~25% at pull 74
    const steps = pityCounterLegendary - SOFT_PITY_START + 1;
    legendaryRate = BASE_RATES.legendary + (0.25 - BASE_RATES.legendary) * (steps / 15);
  }

  const epicRate = BASE_RATES.epic;
  const rareRate = BASE_RATES.rare;
  // common fills the remainder
  const commonRate = Math.max(0, 1 - legendaryRate - epicRate - rareRate);

  const r = Math.random();
  if (r < legendaryRate) return "legendary";
  if (r < legendaryRate + epicRate) return "epic";
  if (r < legendaryRate + epicRate + rareRate) return "rare";
  return "common";
}

function pickHeroForRarity(rarity: "common" | "rare" | "epic" | "legendary", ownedHeroIds: Set<string>): { hero: typeof HEROES[0], isDupe: boolean } {
  const pool = HEROES.filter((h) => h.rarity === rarity);
  // Weight by pullWeight
  const totalWeight = pool.reduce((sum, h) => sum + h.pullWeight, 0);
  let r = Math.random() * totalWeight;
  for (const h of pool) {
    r -= h.pullWeight;
    if (r <= 0) {
      return { hero: h, isDupe: ownedHeroIds.has(h.id) };
    }
  }
  return { hero: pool[0], isDupe: ownedHeroIds.has(pool[0].id) };
}

export async function POST(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;

  let body: any = {};
  try { body = await req.json(); } catch {}
  const count = body.count === 10 ? 10 : 1;
  const cost = count === 10 ? TEN_PULL_COST : SINGLE_PULL_COST;

  if (player.gems < cost) {
    return Response.json({ error: "Insufficient gems", needed: cost, have: player.gems }, { status: 400 });
  }

  const ownedHeroIds = new Set(player.heroInstances.map((h) => h.heroTemplateId));

  // Pre-roll all rarities
  const pulls: Array<{
    hero: typeof HEROES[0];
    rarity: "common" | "rare" | "epic" | "legendary";
    isDupe: boolean;
    pityBeforeLegendary: number;
  }> = [];
  let pityLegendary = player.pityCounterLegendary;
  let pityEpic = player.pityCounterEpic;
  let totalPulls = player.totalPulls;

  for (let i = 0; i < count; i++) {
    const rarity = rollRarity(pityLegendary);
    const { hero, isDupe } = pickHeroForRarity(rarity, ownedHeroIds);
    pulls.push({
      hero,
      rarity,
      isDupe,
      pityBeforeLegendary: pityLegendary,
    });
    // Update pity
    if (rarity === "legendary") {
      pityLegendary = 0;
    } else {
      pityLegendary += 1;
    }
    if (rarity === "epic" || rarity === "legendary") {
      pityEpic = 0;
    } else {
      pityEpic += 1;
    }
    if (!isDupe) ownedHeroIds.add(hero.id);
    totalPulls += 1;
  }

  // Apply changes in a transaction
  const result = await db.$transaction(async (tx) => {
    // Deduct gems
    await tx.player.update({
      where: { id: player.id },
      data: {
        gems: { decrement: cost },
        pityCounterLegendary: pityLegendary,
        pityCounterEpic: pityEpic,
        totalPulls: totalPulls,
      },
    });

    // Write ledger entry for the gem spend
    await tx.ledgerEntry.create({
      data: {
        playerId: player.id,
        currency: "gems",
        amount: -cost,
        source: "gacha_refund",
        refNote: `${count}-pull on standard banner`,
      },
    });

    const results: any[] = [];
    for (const pull of pulls) {
      const existing = await tx.heroInstance.findFirst({
        where: { playerId: player.id, heroTemplateId: pull.hero.id },
      });
      let dupeShardReward = 0;
      if (existing) {
        // Dupe: convert to essence shards based on rarity
        const dupeShards: Record<string, number> = {
          common: 5,
          rare: 15,
          epic: 50,
          legendary: 200,
        };
        dupeShardReward = dupeShards[pull.rarity];
        await tx.heroInstance.update({
          where: { id: existing.id },
          data: { xp: { increment: dupeShardReward } },
        });
      } else {
        await tx.heroInstance.create({
          data: { playerId: player.id, heroTemplateId: pull.hero.id },
        });
      }

      // Audit log
      await tx.gachaPull.create({
        data: {
          playerId: player.id,
          bannerId: "standard",
          heroTemplateId: pull.hero.id,
          rarity: pull.rarity,
          pityBeforeLegendary: pull.pityBeforeLegendary,
          pityBeforeEpic: 0,
        },
      });

      if (dupeShardReward > 0) {
        await tx.player.update({
          where: { id: player.id },
          data: { essenceShards: { increment: dupeShardReward } },
        });
        await tx.ledgerEntry.create({
          data: {
            playerId: player.id,
            currency: "essence_shards",
            amount: dupeShardReward,
            source: "gacha_refund",
            refNote: `Dupe ${pull.hero.name} (${pull.rarity})`,
          },
        });
      }

      results.push({
        heroId: pull.hero.id,
        heroName: pull.hero.name,
        rarity: pull.rarity,
        isDupe: pull.isDupe,
        dupeShardReward,
        pantheon: pull.hero.pantheon,
        role: pull.hero.role,
        element: pull.hero.element,
        color: pull.hero.color,
      });
    }

    return results;
  });

  // Refresh player state
  const updatedPlayer = await db.player.findUnique({ where: { id: player.id } });

  return Response.json({
    pulls: result,
    pityCounterLegendary: pityLegendary,
    pityCounterEpic: pityEpic,
    totalPulls,
    newGemBalance: updatedPlayer?.gems,
    newEssenceBalance: updatedPlayer?.essenceShards,
    cost,
  });
}
