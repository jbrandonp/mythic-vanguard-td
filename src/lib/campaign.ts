// Project Apothica — Campaign definitions
// 8-10 chapters, 60-80 stages, 3 themed realms.

export interface StageWave {
  // seconds between enemy spawns
  spawnInterval: number;
  // enemy types spawned this wave (mixed)
  enemies: { type: string; count: number }[];
  // wave delay (s) before this wave starts
  delay: number;
  // gold reward for clearing wave
  rewardGold: number;
  rewardEssence: number;
}

export interface Stage {
  id: number;
  chapter: number;
  stageInChapter: number;
  realm: "eastern_heavens" | "olympian_peaks" | "neutral_zones";
  name: string;
  description: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  // waypoints for enemy pathing (normalized 0..1 of canvas size)
  path: { x: number; y: number }[];
  // tower placement slots (normalized)
  slots: { x: number; y: number }[];
  waves: StageWave[];
  // starting currency for this stage
  startGold: number;
  startEssence: number;
  // reward for first-time completion
  firstClearGold: number;
  firstClearEssence: number;
  firstClearRunestone: number;
  // unlock requirement
  requiresStage: number;
}

// Helper to build a standard snake path
function snakePath(realm: string): { x: number; y: number }[] {
  return [
    { x: 0, y: 0.2 },
    { x: 0.2, y: 0.2 },
    { x: 0.2, y: 0.5 },
    { x: 0.5, y: 0.5 },
    { x: 0.5, y: 0.2 },
    { x: 0.8, y: 0.2 },
    { x: 0.8, y: 0.8 },
    { x: 0.2, y: 0.8 },
    { x: 0.2, y: 0.6 },
    { x: 1.0, y: 0.6 },
  ];
}

function basicSlots(): { x: number; y: number }[] {
  return [
    { x: 0.15, y: 0.35 },
    { x: 0.35, y: 0.35 },
    { x: 0.45, y: 0.65 },
    { x: 0.65, y: 0.35 },
    { x: 0.7, y: 0.65 },
    { x: 0.35, y: 0.7 },
    { x: 0.85, y: 0.45 },
    { x: 0.55, y: 0.4 },
  ];
}

// Enemy archetypes
export const ENEMY_TYPES: Record<
  string,
  { name: string; hp: number; speed: number; damage: number; resist: Record<string, number>; color: string; size: number; goldReward: number }
> = {
  grunt: {
    name: "Grunt",
    hp: 100,
    speed: 50,
    damage: 10,
    resist: { frost: 0, fire: 0, lightning: 0, elemental: 0 },
    color: "#9CA3AF",
    size: 14,
    goldReward: 5,
  },
  runner: {
    name: "Runner",
    hp: 60,
    speed: 110,
    damage: 8,
    resist: { frost: -0.5, fire: 0, lightning: 0, elemental: 0 },
    color: "#F87171",
    size: 10,
    goldReward: 4,
  },
  brute: {
    name: "Brute",
    hp: 400,
    speed: 30,
    damage: 30,
    resist: { frost: 0, fire: -0.3, lightning: 0.3, elemental: 0 },
    color: "#92400E",
    size: 20,
    goldReward: 12,
  },
  shaman: {
    name: "Shaman",
    hp: 80,
    speed: 60,
    damage: 8,
    resist: { frost: 0.5, fire: 0, lightning: -0.3, elemental: 0.2 },
    color: "#7C3AED",
    size: 12,
    goldReward: 8,
  },
  healer: {
    name: "Healer",
    hp: 120,
    speed: 55,
    damage: 5,
    resist: { frost: 0, fire: -0.2, lightning: 0, elemental: 0.3 },
    color: "#34D399",
    size: 14,
    goldReward: 10,
  },
  flying: {
    name: "Wyvern",
    hp: 150,
    speed: 90,
    damage: 15,
    resist: { frost: 0, fire: 0.3, lightning: -0.4, elemental: 0 },
    color: "#0EA5E9",
    size: 14,
    goldReward: 14,
  },
  boss_eastern: {
    name: "Ox Demon King",
    hp: 6000,
    speed: 35,
    damage: 100,
    resist: { frost: 0.2, fire: 0.2, lightning: 0.2, elemental: 0.2 },
    color: "#7C2D12",
    size: 32,
    goldReward: 200,
  },
  boss_olympian: {
    name: "Typhon",
    hp: 8000,
    speed: 30,
    damage: 120,
    resist: { frost: 0.3, fire: 0.3, lightning: 0.3, elemental: 0.3 },
    color: "#831843",
    size: 36,
    goldReward: 250,
  },
  boss_neutral: {
    name: "Rift Devourer",
    hp: 10000,
    speed: 28,
    damage: 150,
    resist: { frost: 0.4, fire: 0.4, lightning: 0.4, elemental: 0.4 },
    color: "#1E1B4B",
    size: 40,
    goldReward: 300,
  },
};

// Generate 60 stages across 8 chapters
function buildStages(): Stage[] {
  const stages: Stage[] = [];
  let id = 1;
  const realms: Stage["realm"][] = [
    "eastern_heavens",
    "eastern_heavens",
    "eastern_heavens",
    "olympian_peaks",
    "olympian_peaks",
    "olympian_peaks",
    "neutral_zones",
    "neutral_zones",
  ];
  const chapterNames = [
    "Chapter 1: Journey Begins",
    "Chapter 2: Celestial Court",
    "Chapter 3: Demon King's Wrath",
    "Chapter 4: Olympian Gates",
    "Chapter 5: Wrath of the Titans",
    "Chapter 6: Hades' Domain",
    "Chapter 7: Shattered Rifts",
    "Chapter 8: The Final Convergence",
  ];

  const stagesPerChapter = [8, 8, 7, 8, 8, 7, 8, 6]; // = 60 stages

  for (let chapter = 1; chapter <= 8; chapter++) {
    const realm = realms[chapter - 1];
    const count = stagesPerChapter[chapter - 1];
    for (let stageInChapter = 1; stageInChapter <= count; stageInChapter++) {
      const isBoss = stageInChapter === count;
      const stageId = id++;

      // Build waves: difficulty scales with chapter + stage
      const baseDifficulty = (chapter - 1) * 0.5 + stageInChapter * 0.1;
      const waves: StageWave[] = [];

      // 3-5 waves per stage
      const waveCount = isBoss ? 5 : 3 + Math.floor(stageInChapter / 3);
      for (let w = 0; w < waveCount; w++) {
        const isLastWave = w === waveCount - 1;
        const enemies: { type: string; count: number }[] = [];

        if (isBoss && isLastWave) {
          // boss wave
          const bossType =
            realm === "eastern_heavens"
              ? "boss_eastern"
              : realm === "olympian_peaks"
                ? "boss_olympian"
                : "boss_neutral";
          enemies.push({ type: bossType, count: 1 });
          enemies.push({ type: "grunt", count: 8 });
        } else {
          const enemyPool = ["grunt", "runner", "brute", "shaman", "healer", "flying"];
          const enemies_in_wave = 4 + Math.floor(baseDifficulty * 2 + Math.random() * 3);
          for (let i = 0; i < enemies_in_wave; i++) {
            const enemyType = enemyPool[Math.floor(Math.random() * enemyPool.length)];
            const existing = enemies.find((e) => e.type === enemyType);
            if (existing) existing.count++;
            else enemies.push({ type: enemyType, count: 1 });
          }
        }

        waves.push({
          spawnInterval: Math.max(0.4, 1.2 - baseDifficulty * 0.1),
          enemies,
          delay: w === 0 ? 1 : 4,
          rewardGold: 20 + chapter * 5 + w * 5,
          rewardEssence: 5 + chapter + w,
        });
      }

      stages.push({
        id: stageId,
        chapter,
        stageInChapter,
        realm,
        name: `${chapterNames[chapter - 1]} — Stage ${stageInChapter}${isBoss ? " (Boss)" : ""}`,
        description: isBoss
          ? `Boss encounter. Defeat the ${realm === "eastern_heavens" ? "Ox Demon King" : realm === "olympian_peaks" ? "Typhon" : "Rift Devourer"} to advance.`
          : `Defend the ${realm === "eastern_heavens" ? "celestial path" : realm === "olympian_peaks" ? "marble causeway" : "rift corridor"} against ${waveCount} waves of invaders.`,
        difficulty: Math.min(5, Math.ceil(baseDifficulty * 1.5)) as 1 | 2 | 3 | 4 | 5,
        path: snakePath(realm),
        slots: basicSlots(),
        waves,
        startGold: 300 + chapter * 50,
        startEssence: 50 + chapter * 10,
        firstClearGold: 100 + chapter * 30,
        firstClearEssence: 30 + chapter * 10,
        firstClearRunestone: isBoss ? 30 : 5,
        requiresStage: stageId - 1,
      });
    }
  }
  return stages;
}

export const STAGES: Stage[] = buildStages();

export function getStage(id: number): Stage | undefined {
  return STAGES.find((s) => s.id === id);
}
