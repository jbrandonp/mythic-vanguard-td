// POST /api/currency/grant
// Server-authoritative grant from one of 3 approved sources.
import { NextRequest } from "next/server";
import { requirePlayer } from "@/lib/api-auth";
import { db } from "@/lib/db";

const ALLOWED_SOURCES = ["story", "ranked_ladder", "dungeon_replay", "battle_pass", "daily_login", "inner_city", "tower_climb"] as const;
type Source = (typeof ALLOWED_SOURCES)[number];

export async function POST(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;

  const body = await req.json().catch(() => ({}));
  const source: Source = body.source;
  if (!ALLOWED_SOURCES.includes(source)) {
    return Response.json({ error: "Invalid source", allowed: ALLOWED_SOURCES }, { status: 400 });
  }

  const grants: { currency: "gold" | "essence_shards" | "runestones"; amount: number }[] = body.grants || [];
  if (!Array.isArray(grants) || grants.length === 0) {
    return Response.json({ error: "Missing grants array" }, { status: 400 });
  }

  // Cap each grant to a reasonable max to prevent abuse
  const MAX_GRANT = 100000;
  for (const g of grants) {
    if (!["gold", "essence_shards", "runestones"].includes(g.currency)) {
      return Response.json({ error: `Invalid currency: ${g.currency}` }, { status: 400 });
    }
    if (g.amount <= 0 || g.amount > MAX_GRANT) {
      return Response.json({ error: `Amount out of range for ${g.currency}: ${g.amount}` }, { status: 400 });
    }
  }

  await db.$transaction(async (tx) => {
    for (const g of grants) {
      await tx.player.update({
        where: { id: player.id },
        data: { [g.currency]: { increment: g.amount } },
      });
      await tx.ledgerEntry.create({
        data: {
          playerId: player.id,
          currency: g.currency,
          amount: g.amount,
          source,
          refNote: body.refNote || "",
        },
      });
    }
  });

  const updated = await db.player.findUnique({ where: { id: player.id } });
  return Response.json({
    success: true,
    source,
    newBalances: {
      gold: updated?.gold,
      essenceShards: updated?.essenceShards,
      runestones: updated?.runestones,
    },
  });
}
