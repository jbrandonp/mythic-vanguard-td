// GET /api/rune/list
import { NextRequest } from "next/server";
import { requirePlayer } from "@/lib/api-auth";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;
  const runes = await db.rune.findMany({
    where: { playerId: player.id },
    orderBy: { createdAt: "desc" },
  });
  return Response.json({ runes });
}
