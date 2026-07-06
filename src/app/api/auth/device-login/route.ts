// POST /api/auth/device-login
import { NextRequest, NextResponse } from "next/server";
import { getOrCreatePlayer, signToken } from "@/lib/auth";

export async function POST(req: NextRequest) {
  let body: any = {};
  try {
    body = await req.json();
  } catch {}
  const deviceId = body.deviceId || generateDeviceId(req);
  const username = body.username;
  const player = await getOrCreatePlayer(deviceId, username);
  const token = signToken({ playerId: player.id, deviceId: player.deviceId });
  return NextResponse.json({
    token,
    player: serializePlayer(player),
  });
}

function generateDeviceId(req: NextRequest): string {
  const ip = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown";
  const ua = req.headers.get("user-agent") || "unknown";
  let hash = 0;
  for (let i = 0; i < (ip + ua).length; i++) {
    hash = ((hash << 5) - hash + (ip + ua).charCodeAt(i)) | 0;
  }
  return "dev_" + Math.abs(hash).toString(16).padStart(8, "0");
}

function serializePlayer(p: any) {
  return {
    id: p.id,
    username: p.username,
    level: p.level,
    xp: p.xp,
    gold: p.gold,
    essenceShards: p.essenceShards,
    runestones: p.runestones,
    gems: p.gems,
    yggdrasilShards: p.yggdrasilShards,
    campaignStage: p.campaignStage,
    towerClimbFloor: p.towerClimbFloor,
    rankedRating: p.rankedRating,
    pvpWins: p.pvpWins,
    pvpLosses: p.pvpLosses,
    sevenDayLogin: p.sevenDayLogin,
    battlePassOwned: p.battlePassOwned,
    battlePassXp: p.battlePassXp,
  };
}
