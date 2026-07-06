// Project Apothica — Auth utilities
// Device-based JWT auth (simplified for web client; mirrors FastAPI design).

import jwt from "jsonwebtoken";
import { db } from "@/lib/db";

const JWT_SECRET = process.env.JWT_SECRET || "apothica-dev-secret-change-in-prod";
const JWT_EXPIRY = "30d";

export interface TokenPayload {
  playerId: string;
  deviceId: string;
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRY });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch {
    return null;
  }
}

// Get-or-create player for a device id
export async function getOrCreatePlayer(deviceId: string, username?: string) {
  let player = await db.player.findUnique({
    where: { deviceId },
    include: { heroInstances: true },
  });

  if (!player) {
    player = await db.player.create({
      data: {
        deviceId,
        username: username || `Warden-${deviceId.slice(0, 6)}`,
        // Grant starting gems so new players can immediately pull on the gacha (10-pull = 900 gems)
        gems: 5000,
      },
      include: { heroInstances: true },
    });
    // grant starter heroes
    await grantStarterHeroes(player.id);
    // create inner city
    await db.innerCity.create({ data: { playerId: player.id } });
    await db.dailyStreak.create({ data: { playerId: player.id, lastClaimDate: "" } });
    // refresh with starter heroes
    player = await db.player.findUnique({
      where: { id: player.id },
      include: { heroInstances: true },
    })!;
  }

  await db.player.update({
    where: { id: player.id },
    data: { lastLoginAt: new Date() },
  });

  return player!;
}

// Starter heroes (also matches 7-day onboarding gift design)
const STARTER_HEROES = ["jingwei", "moltling", "tideling"];

export async function grantStarterHeroes(playerId: string) {
  for (const heroId of STARTER_HEROES) {
    const existing = await db.heroInstance.findFirst({
      where: { playerId, heroTemplateId: heroId },
    });
    if (!existing) {
      await db.heroInstance.create({
        data: { playerId, heroTemplateId: heroId },
      });
    }
  }
}

// Day-2 through day-7 onboarding heroes
export const ONBOARDING_SCHEDULE: { day: number; heroId: string; note: string }[] = [
  { day: 1, heroId: "jingwei", note: "Day 1: Jingwei (Starter)" },
  { day: 2, heroId: "nymph", note: "Day 2: Forest Nymph" },
  { day: 3, heroId: "stoneguard", note: "Day 3: Stone Guard" },
  { day: 4, heroId: "leigong", note: "Day 4: Leigong" },
  { day: 5, heroId: "hades", note: "Day 5: Hades" },
  { day: 6, heroId: "saint", note: "Day 6: Sword Saint (Carry)" },
  { day: 7, heroId: "wukong", note: "Day 7: Sun Wukong (Legendary Carry)" },
];

export async function claimDailyLogin(playerId: string): Promise<{
  claimed: boolean;
  day: number;
  heroId?: string;
  gold?: number;
  essence?: number;
  message: string;
}> {
  const player = await db.player.findUnique({
    where: { id: playerId },
    include: { dailyStreak: true },
  });
  if (!player) return { claimed: false, day: 0, message: "Player not found" };

  const today = new Date().toISOString().slice(0, 10);
  if (player.dailyStreak?.lastClaimDate === today) {
    return { claimed: false, day: player.dailyStreak.currentStreak, message: "Already claimed today" };
  }

  const newStreak = (player.dailyStreak?.currentStreak || 0) + 1;
  if (newStreak > 7) {
    // After 7 days, reset to a steady-state daily reward
    const goldReward = 100;
    const essenceReward = 30;
    await db.$transaction([
      db.player.update({
        where: { id: playerId },
        data: { gold: { increment: goldReward }, essenceShards: { increment: essenceReward } },
      }),
      db.ledgerEntry.create({
        data: { playerId, currency: "gold", amount: goldReward, source: "daily_login", refNote: `Daily login day ${newStreak}` },
      }),
      db.ledgerEntry.create({
        data: { playerId, currency: "essence_shards", amount: essenceReward, source: "daily_login", refNote: `Daily login day ${newStreak}` },
      }),
      db.dailyStreak.update({
        where: { playerId },
        data: { currentStreak: newStreak, lastClaimDate: today, totalClaims: { increment: 1 } },
      }),
    ]);
    return { claimed: true, day: newStreak, gold: goldReward, essence: essenceReward, message: `Daily reward: ${goldReward} gold, ${essenceReward} essence` };
  }

  // Days 1-7: grant scheduled hero + currency
  const scheduled = ONBOARDING_SCHEDULE[newStreak - 1];
  const goldReward = 50 + newStreak * 25;
  const essenceReward = 20 + newStreak * 10;

  // Check if player already has this hero
  const existing = await db.heroInstance.findFirst({
    where: { playerId, heroTemplateId: scheduled.heroId },
  });

  await db.$transaction(async (tx) => {
    if (!existing) {
      await tx.heroInstance.create({ data: { playerId, heroTemplateId: scheduled.heroId } });
    }
    await tx.player.update({
      where: { id: playerId },
      data: { gold: { increment: goldReward }, essenceShards: { increment: essenceReward }, sevenDayLogin: newStreak },
    });
    await tx.ledgerEntry.create({
      data: { playerId, currency: "gold", amount: goldReward, source: "daily_login", refNote: scheduled.note },
    });
    await tx.ledgerEntry.create({
      data: { playerId, currency: "essence_shards", amount: essenceReward, source: "daily_login", refNote: scheduled.note },
    });
    await tx.dailyStreak.update({
      where: { playerId },
      data: { currentStreak: newStreak, lastClaimDate: today, totalClaims: { increment: 1 } },
    });
  });

  return {
    claimed: true,
    day: newStreak,
    heroId: scheduled.heroId,
    gold: goldReward,
    essence: essenceReward,
    message: `${scheduled.note} + ${goldReward} gold + ${essenceReward} essence`,
  };
}
