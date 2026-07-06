// GET /api/hero/list — return all hero instances for the player
import { NextRequest } from "next/server";
import { requirePlayer } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;
  return Response.json({
    heroes: player.heroInstances.map((h) => ({
      id: h.id,
      heroId: h.heroTemplateId,
      level: h.level,
      xp: h.xp,
      stars: h.stars,
      runeSlots: JSON.parse(h.runeSlots),
    })),
  });
}
