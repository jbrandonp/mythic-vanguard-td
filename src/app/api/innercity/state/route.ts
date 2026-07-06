// Inner City — meta building
// GET /api/innercity/state
// POST /api/innercity/collect (passive resource generation)
// POST /api/innercity/upgrade (level up a building)
import { NextRequest } from "next/server";
import { requirePlayer } from "@/lib/api-auth";
import { db } from "@/lib/db";

const BUILDINGS = ["goldMine", "essenceWell", "runestoneQuarry", "barracks", "workshop"] as const;
type Building = (typeof BUILDINGS)[number];

// Each level: production rate, upgrade cost
function productionRate(building: Building, level: number): { currency: string; perHour: number } {
  switch (building) {
    case "goldMine": return { currency: "gold", perHour: 50 * level };
    case "essenceWell": return { currency: "essence_shards", perHour: 10 * level };
    case "runestoneQuarry": return { currency: "runestones", perHour: 3 * level };
    case "barracks": return { currency: "xp", perHour: 20 * level };
    case "workshop": return { currency: "tech", perHour: level };
  }
}

function upgradeCost(building: Building, currentLevel: number): { gold: number; essence: number } {
  const base = currentLevel * 100;
  return { gold: base * 2, essence: base };
}

export async function GET(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;

  if (!player.innerCity) {
    await db.innerCity.create({ data: { playerId: player.id } });
  }
  const city = player.innerCity || await db.innerCity.findUnique({ where: { playerId: player.id } });
  if (!city) return Response.json({ error: "No city" }, { status: 500 });

  // Calculate pending production
  const elapsed = (Date.now() - city.lastCollectedAt.getTime()) / 1000 / 3600; // hours
  const pending: any = {};
  for (const b of BUILDINGS) {
    const lvl = b === "goldMine" ? city.goldMineLvl
      : b === "essenceWell" ? city.essenceWellLvl
      : b === "runestoneQuarry" ? city.runestoneQuarryLvl
      : b === "barracks" ? city.barracksLvl
      : city.workshopLvl;
    const rate = productionRate(b, lvl);
    pending[b] = { ...rate, pending: Math.floor(rate.perHour * Math.min(elapsed, 24)) };
  }

  return Response.json({
    levels: {
      goldMine: city.goldMineLvl,
      essenceWell: city.essenceWellLvl,
      runestoneQuarry: city.runestoneQuarryLvl,
      barracks: city.barracksLvl,
      workshop: city.workshopLvl,
    },
    pending,
    lastCollectedAt: city.lastCollectedAt,
    techFlags: JSON.parse(city.techFlags),
    upgradeCosts: Object.fromEntries(
      BUILDINGS.map((b) => {
        const lvl = b === "goldMine" ? city.goldMineLvl
          : b === "essenceWell" ? city.essenceWellLvl
          : b === "runestoneQuarry" ? city.runestoneQuarryLvl
          : b === "barracks" ? city.barracksLvl
          : city.workshopLvl;
        return [b, upgradeCost(b, lvl)];
      }),
    ),
    productionRates: Object.fromEntries(
      BUILDINGS.map((b) => {
        const lvl = b === "goldMine" ? city.goldMineLvl
          : b === "essenceWell" ? city.essenceWellLvl
          : b === "runestoneQuarry" ? city.runestoneQuarryLvl
          : b === "barracks" ? city.barracksLvl
          : city.workshopLvl;
        return [b, productionRate(b, lvl)];
      }),
    ),
  });
}

export async function POST(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;

  const body = await req.json().catch(() => ({}));
  const action = body.action;
  let city = player.innerCity;
  if (!city) {
    city = await db.innerCity.create({ data: { playerId: player.id } });
  }

  if (action === "collect") {
    const elapsed = (Date.now() - city.lastCollectedAt.getTime()) / 1000 / 3600;
    const elapsedCapped = Math.min(elapsed, 24);
    const goldGain = Math.floor(50 * city.goldMineLvl * elapsedCapped);
    const essenceGain = Math.floor(10 * city.essenceWellLvl * elapsedCapped);
    const runestoneGain = Math.floor(3 * city.runestoneQuarryLvl * elapsedCapped);
    const xpGain = Math.floor(20 * city.barracksLvl * elapsedCapped);

    await db.$transaction([
      db.player.update({
        where: { id: player.id },
        data: {
          gold: { increment: goldGain },
          essenceShards: { increment: essenceGain },
          runestones: { increment: runestoneGain },
          xp: { increment: xpGain },
        },
      }),
      db.innerCity.update({
        where: { playerId: player.id },
        data: { lastCollectedAt: new Date() },
      }),
      db.ledgerEntry.create({
        data: { playerId: player.id, currency: "gold", amount: goldGain, source: "inner_city", refNote: "Gold Mine production" },
      }),
      db.ledgerEntry.create({
        data: { playerId: player.id, currency: "essence_shards", amount: essenceGain, source: "inner_city", refNote: "Essence Well production" },
      }),
      db.ledgerEntry.create({
        data: { playerId: player.id, currency: "runestones", amount: runestoneGain, source: "inner_city", refNote: "Runestone Quarry production" },
      }),
    ]);

    return Response.json({
      success: true,
      collected: { gold: goldGain, essence: essenceGain, runestones: runestoneGain, xp: xpGain },
    });
  }

  if (action === "upgrade") {
    const building = body.building as Building;
    if (!BUILDINGS.includes(building)) return Response.json({ error: "Invalid building" }, { status: 400 });
    const currentLevel =
      building === "goldMine" ? city.goldMineLvl
      : building === "essenceWell" ? city.essenceWellLvl
      : building === "runestoneQuarry" ? city.runestoneQuarryLvl
      : building === "barracks" ? city.barracksLvl
      : city.workshopLvl;
    if (currentLevel >= 20) return Response.json({ error: "Max level" }, { status: 400 });
    const cost = upgradeCost(building, currentLevel);
    if (player.gold < cost.gold || player.essenceShards < cost.essence) {
      return Response.json({ error: "Insufficient resources", cost, have: { gold: player.gold, essence: player.essenceShards } }, { status: 400 });
    }

    const field = `${building}Lvl` as any;
    await db.$transaction([
      db.player.update({
        where: { id: player.id },
        data: {
          gold: { decrement: cost.gold },
          essenceShards: { decrement: cost.essence },
        },
      }),
      db.innerCity.update({
        where: { playerId: player.id },
        data: { [field]: { increment: 1 } },
      }),
      db.ledgerEntry.create({
        data: { playerId: player.id, currency: "gold", amount: -cost.gold, source: "inner_city", refNote: `Upgrade ${building} to Lvl ${currentLevel + 1}` },
      }),
      db.ledgerEntry.create({
        data: { playerId: player.id, currency: "essence_shards", amount: -cost.essence, source: "inner_city", refNote: `Upgrade ${building} to Lvl ${currentLevel + 1}` },
      }),
    ]);

    return Response.json({ success: true, building, newLevel: currentLevel + 1, cost });
  }

  return Response.json({ error: "Unknown action" }, { status: 400 });
}
