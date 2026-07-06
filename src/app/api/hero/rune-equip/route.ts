// POST /api/hero/rune-equip — equip a rune to a hero instance
import { NextRequest } from "next/server";
import { requirePlayer } from "@/lib/api-auth";
import { db } from "@/lib/db";

export async function POST(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;
  const body = await req.json().catch(() => ({}));
  const { heroInstanceId, runeId, slot } = body;
  if (!heroInstanceId || !runeId || slot === undefined) {
    return Response.json({ error: "Missing params" }, { status: 400 });
  }
  if (slot < 0 || slot > 2) {
    return Response.json({ error: "Invalid slot (0-2)" }, { status: 400 });
  }
  const hero = player.heroInstances.find((h) => h.id === heroInstanceId);
  if (!hero) return Response.json({ error: "Hero not owned" }, { status: 404 });

  // Check rune ownership
  const rune = await db.rune.findFirst({ where: { id: runeId, playerId: player.id } });
  if (!rune) return Response.json({ error: "Rune not owned" }, { status: 404 });

  // Check rune isn't already equipped elsewhere
  const allHeroes = await db.heroInstance.findMany({ where: { playerId: player.id } });
  for (const h of allHeroes) {
    const slots = JSON.parse(h.runeSlots);
    for (let i = 0; i < slots.length; i++) {
      if (slots[i] === runeId && h.id !== heroInstanceId) {
        // unequip from there first
        slots[i] = null;
        await db.heroInstance.update({ where: { id: h.id }, data: { runeSlots: JSON.stringify(slots) } });
      }
    }
  }

  // Equip on target
  const slots = JSON.parse(hero.runeSlots);
  slots[slot] = runeId;
  await db.heroInstance.update({ where: { id: heroInstanceId }, data: { runeSlots: JSON.stringify(slots) } });

  return Response.json({ success: true, runeSlots: slots });
}
