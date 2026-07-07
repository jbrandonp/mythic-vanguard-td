// POST /api/tower/start — get tower climb stage for the player's current floor
import { NextRequest } from "next/server";
import { requirePlayer } from "@/lib/api-auth";
import { buildTowerClimbStage } from "@/lib/modes";

export async function POST(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;

  const body = await req.json().catch(() => ({}));
  const floor = Number(body.floor) || player.towerClimbFloor + 1;
  const stage = buildTowerClimbStage(floor);
  return Response.json({ stage, floor });
}
