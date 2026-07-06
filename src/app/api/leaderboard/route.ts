// GET /api/leaderboard — top players by ranked rating (uses Match table for AI opponents; here we use Player table)
import { db } from "@/lib/db";

export async function GET() {
  // Top 50 by ranked rating. Mix in some AI-generated entries to populate the leaderboard.
  const players = await db.player.findMany({
    orderBy: { rankedRating: "desc" },
    take: 50,
    select: { id: true, username: true, rankedRating: true, pvpWins: true, pvpLosses: true, level: true },
  });

  // If too few players, augment with fake AI entries
  const aiEntries = [
    { id: "ai_1", username: "OlympianMaster", rankedRating: 2850, pvpWins: 412, pvpLosses: 88, level: 60, isAI: true },
    { id: "ai_2", username: "WukongHeir", rankedRating: 2720, pvpWins: 388, pvpLosses: 102, level: 58, isAI: true },
    { id: "ai_3", username: "RiftBreaker", rankedRating: 2640, pvpWins: 351, pvpLosses: 124, level: 55, isAI: true },
    { id: "ai_4", username: "StoneGuardian", rankedRating: 2510, pvpWins: 312, pvpLosses: 158, level: 52, isAI: true },
    { id: "ai_5", username: "FrostSage", rankedRating: 2390, pvpWins: 285, pvpLosses: 175, level: 50, isAI: true },
    { id: "ai_6", username: "EmberKnight", rankedRating: 2280, pvpWins: 264, pvpLosses: 188, level: 48, isAI: true },
    { id: "ai_7", username: "VoidWalker", rankedRating: 2170, pvpWins: 245, pvpLosses: 200, level: 46, isAI: true },
    { id: "ai_8", username: "AetherWarden", rankedRating: 2060, pvpWins: 224, pvpLosses: 215, level: 44, isAI: true },
    { id: "ai_9", username: "Pantheon", rankedRating: 1950, pvpWins: 198, pvpLosses: 230, level: 42, isAI: true },
    { id: "ai_10", username: "Hoplite", rankedRating: 1850, pvpWins: 175, pvpLosses: 240, level: 40, isAI: true },
  ];

  const combined = [
    ...aiEntries,
    ...players.map((p) => ({ ...p, isAI: false })),
  ];
  combined.sort((a, b) => b.rankedRating - a.rankedRating);

  return Response.json({ leaderboard: combined.slice(0, 50) });
}
