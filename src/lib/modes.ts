// Project Apothica — Tower Climb (endless PvE ladder)
// Distinct meta from PvP — emphasizes sustained survivability.

export interface TowerClimbFloor {
  floor: number;
  // wave data — procedurally generated but seed-locked
  enemyBoost: number; // HP/damage multiplier 1.0 + floor*0.12
  spawnInterval: number;
  enemyTypes: string[];
  enemiesPerWave: number;
  rewardGold: number;
  rewardEssence: number;
  rewardRunestone: number; // every 5 floors
}

export function buildTowerClimbFloor(floor: number): TowerClimbFloor {
  const pool = ["grunt", "runner", "brute", "shaman", "healer", "flying"];
  const types: string[] = [];
  const numTypes = Math.min(pool.length, 2 + Math.floor(floor / 5));
  for (let i = 0; i < numTypes; i++) {
    types.push(pool[(floor + i) % pool.length]);
  }
  return {
    floor,
    enemyBoost: 1.0 + floor * 0.12,
    spawnInterval: Math.max(0.3, 1.0 - floor * 0.02),
    enemyTypes: types,
    enemiesPerWave: 8 + floor * 2,
    rewardGold: 50 + floor * 10,
    rewardEssence: 20 + floor * 3,
    rewardRunestone: floor % 5 === 0 ? 20 + floor * 2 : 0,
  };
}

// Build a basic tower-climb stage from a floor
export function buildTowerClimbStage(floor: number) {
  const f = buildTowerClimbFloor(floor);
  return {
    id: 9000 + floor,
    chapter: 99,
    stageInChapter: floor,
    realm: "neutral_zones" as const,
    name: `Tower Climb — Floor ${floor}`,
    description: `Endless survivability test. Enemy power is ${(f.enemyBoost * 100).toFixed(0)}% of base. Each floor harder than the last.`,
    difficulty: 5 as const,
    path: [
      { x: 0, y: 0.25 },
      { x: 0.3, y: 0.25 },
      { x: 0.3, y: 0.75 },
      { x: 0.6, y: 0.75 },
      { x: 0.6, y: 0.25 },
      { x: 0.9, y: 0.25 },
      { x: 0.9, y: 0.75 },
      { x: 1.0, y: 0.75 },
    ],
    slots: [
      { x: 0.2, y: 0.5 },
      { x: 0.45, y: 0.5 },
      { x: 0.7, y: 0.5 },
      { x: 0.15, y: 0.4 },
      { x: 0.4, y: 0.4 },
      { x: 0.65, y: 0.4 },
      { x: 0.85, y: 0.5 },
      { x: 0.2, y: 0.6 },
    ],
    waves: [
      {
        spawnInterval: f.spawnInterval,
        enemies: f.enemyTypes.map((t) => ({ type: t, count: Math.floor(f.enemiesPerWave / f.enemyTypes.length) })),
        delay: 2,
        rewardGold: f.rewardGold,
        rewardEssence: f.rewardEssence,
      },
    ],
    startGold: 400,
    startEssence: 80,
    firstClearGold: f.rewardGold,
    firstClearEssence: f.rewardEssence,
    firstClearRunestone: f.rewardRunestone,
    requiresStage: 0,
  };
}

// ===== PvP Mode (Ranked Arena) =====
// Distinct from Tower Climb — burst-focused. We simulate an opponent squad and resolve combat via
// a fast auto-resolver using squad aggregate stats + a touch of randomness.

export interface SquadSnapshot {
  heroIds: string[]; // hero template ids
  totalPower: number;
  burstScore: number;
  sustainScore: number;
  controlScore: number;
}

export function computeSquadSnapshot(heroIds: string[]): SquadSnapshot {
  // import lazily — this is isomorphic
  // we compute aggregate power
  const heroData = heroIds.map((id) => HERO_POWER[id]).filter(Boolean);
  let totalPower = 0;
  let burstScore = 0;
  let sustainScore = 0;
  let controlScore = 0;
  for (const h of heroData) {
    totalPower += h.power;
    burstScore += h.burst;
    sustainScore += h.sustain;
    controlScore += h.control;
  }
  return { heroIds, totalPower, burstScore, sustainScore, controlScore };
}

// Power scores per hero (rough manual tuning — readable, not data-mined)
const HERO_POWER: Record<string, { power: number; burst: number; sustain: number; control: number }> = {
  wukong: { power: 950, burst: 95, sustain: 30, control: 20 },
  nezha: { power: 900, burst: 90, sustain: 25, control: 15 },
  change: { power: 600, burst: 10, sustain: 90, control: 40 },
  bajie: { power: 750, burst: 30, sustain: 85, control: 50 },
  erlang: { power: 850, burst: 80, sustain: 30, control: 30 },
  leigong: { power: 700, burst: 70, sustain: 30, control: 50 },
  guanyin: { power: 580, burst: 5, sustain: 95, control: 60 },
  yanwang: { power: 780, burst: 40, sustain: 80, control: 60 },
  nwa: { power: 720, burst: 50, sustain: 70, control: 70 },
  jingwei: { power: 480, burst: 30, sustain: 50, control: 80 },
  zeus: { power: 1000, burst: 100, sustain: 25, control: 50 },
  medusa: { power: 880, burst: 70, sustain: 30, control: 100 },
  spartan: { power: 800, burst: 40, sustain: 80, control: 70 },
  saint: { power: 870, burst: 90, sustain: 30, control: 30 },
  athena: { power: 850, burst: 60, sustain: 70, control: 80 },
  hades: { power: 820, burst: 80, sustain: 50, control: 40 },
  apollo: { power: 720, burst: 50, sustain: 80, control: 30 },
  hermes: { power: 580, burst: 40, sustain: 50, control: 70 },
  minotaur: { power: 740, burst: 50, sustain: 75, control: 30 },
  nymph: { power: 420, burst: 10, sustain: 70, control: 30 },
  warden: { power: 880, burst: 30, sustain: 100, control: 70 },
  voidcaller: { power: 950, burst: 95, sustain: 20, control: 50 },
  emberdrake: { power: 770, burst: 80, sustain: 40, control: 30 },
  frostweaver: { power: 720, burst: 60, sustain: 30, control: 90 },
  stoneguard: { power: 680, burst: 25, sustain: 85, control: 40 },
  shadowmender: { power: 580, burst: 20, sustain: 90, control: 50 },
  sproutling: { power: 380, burst: 15, sustain: 80, control: 30 },
  moltling: { power: 450, burst: 60, sustain: 20, control: 10 },
  pixie: { power: 380, burst: 25, sustain: 40, control: 40 },
  tideling: { power: 460, burst: 30, sustain: 60, control: 60 },
  // Norse
  thor: { power: 980, burst: 95, sustain: 30, control: 40 },
  odin: { power: 880, burst: 50, sustain: 60, control: 80 },
  freya: { power: 820, burst: 30, sustain: 95, control: 50 },
  loki: { power: 850, burst: 85, sustain: 30, control: 50 },
  tyr: { power: 800, burst: 40, sustain: 85, control: 65 },
  heimdall: { power: 720, burst: 40, sustain: 50, control: 70 },
  baldur: { power: 680, burst: 20, sustain: 90, control: 50 },
  hel: { power: 780, burst: 75, sustain: 50, control: 40 },
  fenrir: { power: 920, burst: 60, sustain: 90, control: 30 },
  jormungandr: { power: 900, burst: 70, sustain: 40, control: 100 },
  // Egyptian
  ra: { power: 950, burst: 90, sustain: 35, control: 40 },
  anubis: { power: 880, burst: 85, sustain: 30, control: 50 },
  isis: { power: 850, burst: 30, sustain: 100, control: 60 },
  horus: { power: 870, burst: 85, sustain: 35, control: 40 },
  set: { power: 780, burst: 50, sustain: 75, control: 60 },
  bastet: { power: 700, burst: 45, sustain: 50, control: 50 },
  thoth: { power: 720, burst: 30, sustain: 60, control: 80 },
  osiris: { power: 880, burst: 30, sustain: 95, control: 65 },
  sekhmet: { power: 800, burst: 80, sustain: 55, control: 30 },
  hathor: { power: 580, burst: 20, sustain: 75, control: 40 },
};

// Resolve a PvP match — returns winning side ("A" | "B") and scores
export function resolvePvPMatch(
  a: SquadSnapshot,
  b: SquadSnapshot,
): { winner: "A" | "B"; scoreA: number; scoreB: number; ratingDelta: number } {
  // Burst meta: first 30% of weight is burst, then 40% power, 20% sustain, 10% control
  const scoreA = a.burstScore * 0.3 + a.totalPower * 0.4 + a.sustainScore * 0.2 + a.controlScore * 0.1;
  const scoreB = b.burstScore * 0.3 + b.totalPower * 0.4 + b.sustainScore * 0.2 + b.controlScore * 0.1;

  // add randomness for upsets
  const rolledA = scoreA * (0.85 + Math.random() * 0.3);
  const rolledB = scoreB * (0.85 + Math.random() * 0.3);
  const winner = rolledA >= rolledB ? "A" : "B";

  // ELO-style rating delta
  const expectedA = 1 / (1 + Math.pow(10, (scoreB - scoreA) / 400));
  const expectedB = 1 - expectedA;
  const actualA = winner === "A" ? 1 : 0;
  const k = 32;
  const delta = Math.round(k * (actualA - expectedA));
  return { winner, scoreA: Math.round(rolledA), scoreB: Math.round(rolledB), ratingDelta: delta };
}
