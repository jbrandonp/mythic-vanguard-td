// POST /api/squad/save — save a squad loadout
// GET /api/squad/list — list all saved squads
import { NextRequest } from "next/server";
import { requirePlayer } from "@/lib/api-auth";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;
  const squads = await db.squad.findMany({
    where: { playerId: player.id },
    orderBy: { createdAt: "desc" },
  });
  return Response.json({ squads });
}

export async function POST(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;
  const body = await req.json().catch(() => ({}));
  const { name, slot1, slot2, slot3, slot4, slot5, isPvP } = body;
  if (!name) return Response.json({ error: "Missing squad name" }, { status: 400 });
  // Validate ownership
  for (const hid of [slot1, slot2, slot3, slot4, slot5].filter(Boolean)) {
    const owned = player.heroInstances.find((h) => h.id === hid);
    if (!owned) return Response.json({ error: `Hero instance not owned: ${hid}` }, { status: 400 });
  }
  const squad = await db.squad.create({
    data: { playerId: player.id, name, slot1, slot2, slot3, slot4, slot5, isPvP: !!isPvP },
  });
  return Response.json({ squad });
}
