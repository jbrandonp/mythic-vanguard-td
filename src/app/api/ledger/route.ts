// GET /api/ledger — return recent ledger entries for the player
import { NextRequest } from "next/server";
import { requirePlayer } from "@/lib/api-auth";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;
  const entries = await db.ledgerEntry.findMany({
    where: { playerId: player.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return Response.json({ entries });
}
