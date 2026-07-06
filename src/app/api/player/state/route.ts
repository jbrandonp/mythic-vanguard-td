// GET /api/player/state — return full player state including hero instances
import { NextRequest } from "next/server";
import { requirePlayer } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  const { error, player } = await requirePlayer(req);
  if (error || !player) return error;
  return Response.json({
    player: {
      id: player.id,
      username: player.username,
      level: player.level,
      xp: player.xp,
      gold: player.gold,
      essenceShards: player.essenceShards,
      runestones: player.runestones,
      gems: player.gems,
      yggdrasilShards: player.yggdrasilShards,
      campaignStage: player.campaignStage,
      towerClimbFloor: player.towerClimbFloor,
      rankedRating: player.rankedRating,
      pvpWins: player.pvpWins,
      pvpLosses: player.pvpLosses,
      sevenDayLogin: player.sevenDayLogin,
      battlePassOwned: player.battlePassOwned,
      battlePassXp: player.battlePassXp,
      pityCounterLegendary: player.pityCounterLegendary,
      pityCounterEpic: player.pityCounterEpic,
      totalPulls: player.totalPulls,
    },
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
