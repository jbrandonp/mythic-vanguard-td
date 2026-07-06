// POST /api/daily/claim — 7-day onboarding gift + ongoing daily
import { NextRequest } from "next/server";
import { requirePlayer } from "@/lib/api-auth";
import { claimDailyLogin } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;
  const result = await claimDailyLogin(player.id);
  return Response.json(result);
}
