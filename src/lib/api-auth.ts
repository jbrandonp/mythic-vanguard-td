// Shared auth helper for API routes
import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { db } from "@/lib/db";

export async function requirePlayer(req: NextRequest) {
  const auth = req.headers.get("authorization") || "";
  const token = auth.replace(/^Bearer\s+/i, "");
  if (!token) {
    return {
      error: NextResponse.json({ error: "Missing auth token" }, { status: 401 }),
      player: null,
    };
  }
  const payload = verifyToken(token);
  if (!payload) {
    return {
      error: NextResponse.json({ error: "Invalid or expired token" }, { status: 401 }),
      player: null,
    };
  }
  const player = await db.player.findUnique({
    where: { id: payload.playerId },
    include: {
      heroInstances: { include: { template: true } },
      innerCity: true,
      dailyStreak: true,
    },
  });
  if (!player) {
    return {
      error: NextResponse.json({ error: "Player not found" }, { status: 404 }),
      player: null,
    };
  }
  return { error: null, player };
}

export type AuthedPlayer = NonNullable<Awaited<ReturnType<typeof requirePlayer>>["player"]>;
