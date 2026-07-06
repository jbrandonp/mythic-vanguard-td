// GET /api/rune/list — list all runes owned by the player
// POST /api/rune/craft — craft a random rune (cost: 50 runestones)
import { NextRequest } from "next/server";
import { requirePlayer } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { RUNE_POOL } from "@/lib/runes";

export async function GET(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;
  const runes = await db.rune.findMany({ where: { playerId: player.id } });
  return Response.json({ runes });
}

export async function POST(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;

  const CRAFT_COST = 50;
  if (player.runestones < CRAFT_COST) {
    return Response.json({ error: "Not enough runestones", needed: CRAFT_COST, have: player.runestones }, { status: 400 });
  }

  // Roll rarity: 60% common, 28% rare, 10% epic, 2% legendary
  const r = Math.random();
  let rarity: "common" | "rare" | "epic" | "legendary" = "common";
  if (r < 0.02) rarity = "legendary";
  else if (r < 0.12) rarity = "epic";
  else if (r < 0.40) rarity = "rare";

  // Pick a random rune from the pool of that rarity
  const pool = RUNE_POOL.filter((rn) => rn.rarity === rarity);
  const chosen = pool[Math.floor(Math.random() * pool.length)] || RUNE_POOL[0];

  const rune = await db.rune.create({
    data: {
      playerId: player.id,
      name: chosen.name,
      description: chosen.description,
      category: chosen.category,
      damagePct: chosen.damagePct,
      hpPct: chosen.hpPct,
      attackSpeedPct: chosen.attackSpeedPct,
      rangePct: chosen.rangePct,
      cooldownPct: chosen.cooldownPct,
      rarity: chosen.rarity,
    },
  });

  await db.$transaction([
    db.player.update({
      where: { id: player.id },
      data: { runestones: { decrement: CRAFT_COST } },
    }),
    db.ledgerEntry.create({
      data: { playerId: player.id, currency: "runestones", amount: -CRAFT_COST, source: "dungeon_replay", refNote: "Rune crafting" },
    }),
  ]);

  return Response.json({ rune, cost: CRAFT_COST });
}
