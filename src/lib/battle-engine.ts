// Project Apothica — Tower Defense Battle Engine
// Pure TypeScript simulation — renders to <canvas>. Server-authoritative currency
// grants are submitted AFTER the battle concludes (via /api/campaign/complete).
// Hero balance overrides are fetched from /api/config (Live Ops remote config).

import { HeroDef, ELEMENT_COLOR } from "@/lib/heroes";
import { Stage, ENEMY_TYPES } from "@/lib/campaign";
import { RUNE_BY_ID } from "@/lib/runes";

// Cached Live Ops balance overrides (fetched once at battle start)
let _balanceOverrides: Record<string, { base_damage_multiplier?: number; rune_scaling_multiplier?: number }> | null = null;

export async function fetchBalanceOverrides(): Promise<void> {
  try {
    const res = await fetch("/api/config");
    if (res.ok) {
      const data = await res.json();
      _balanceOverrides = data.hero_balance_overrides || {};
    }
  } catch {
    _balanceOverrides = {};
  }
}

export function getBalanceOverride(heroId: string): { base_damage_multiplier?: number; rune_scaling_multiplier?: number } {
  if (!_balanceOverrides) return {};
  return _balanceOverrides[heroId] || {};
}

export interface BattleHeroInstance {
  heroDef: HeroDef;
  level: number;
  runes: (typeof RUNE_BY_ID)[keyof typeof RUNE_BY_ID][];
}

export interface BattleEnemy {
  id: number;
  type: string;
  hp: number;
  maxHp: number;
  speed: number;
  baseSpeed: number;
  damage: number;
  resist: Record<string, number>;
  color: string;
  size: number;
  goldReward: number;
  // pathing
  pathIndex: number;
  x: number;
  y: number;
  // status effects
  slowPct: number; // 0..1
  slowUntil: number;
  burnDps: number;
  burnUntil: number;
  stunned: boolean;
  stunUntil: number;
}

export interface BattleTower {
  id: number;
  heroDef: HeroDef;
  level: number;
  slotIndex: number;
  x: number;
  y: number;
  damage: number;
  attackRange: number;
  attackSpeed: number;
  attackCooldown: number; // current
  hp: number;
  maxHp: number;
  shield: number;
  // skill
  skillCooldown: number; // current
  skillReadyAt: number;
  // rune modifiers
  damageMult: number;
  hpMult: number;
  attackSpeedMult: number;
  rangeMult: number;
  cooldownMult: number;
  // status buffs
  damageBuffUntil: number;
  damageBuffPct: number;
  speedBuffUntil: number;
  speedBuffPct: number;
}

export interface Projectile {
  id: number;
  x: number;
  y: number;
  targetId: number | null;
  targetX: number;
  targetY: number;
  speed: number;
  damage: number;
  color: string;
  element: string;
  onHit?: "frost" | "fire" | "lightning" | "elemental";
  trail?: { x: number; y: number; alpha: number }[];
}

// Particle effects for visual juice
export interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number; // 0..1, decreases over time
  maxLife: number; // seconds
  size: number;
  color: string;
  type: "spark" | "smoke" | "shard" | "ring" | "lightning";
  rotation?: number;
}

// Floating damage / heal / combo numbers
export interface FloatingText {
  id: number;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  size: number;
  isCrit?: boolean;
}

export interface BattleState {
  enemies: BattleEnemy[];
  towers: BattleTower[];
  projectiles: Projectile[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  // waves
  stage: Stage;
  waveIndex: number;
  waveStartTime: number;
  waveSpawnQueue: { type: string; spawnAt: number }[];
  allWavesCompleted: boolean;
  // economy (in-battle gold for placing/upgrading)
  gold: number;
  essence: number;
  // lives
  lives: number;
  maxLives: number;
  // timing
  elapsed: number;
  gameOver: boolean;
  victory: boolean;
  // stats
  enemiesKilled: number;
  totalGoldEarned: number;
  // combo system
  combo: number;
  comboTimer: number; // seconds remaining before combo resets
  maxCombo: number;
  comboKills: number; // kills in current combo window
  // last stand: when lives == 1, enemies slow 30% (near-miss hope)
  lastStandActive: boolean;
  // boss intro cinematic state
  bossIntroActive: boolean;
  bossIntroTimer: number;
  bossIntroName: string;
  // screen shake
  shakeIntensity: number;
  shakeTimer: number;
  // slow motion (on boss kills)
  timeScale: number;
  slowMoTimer: number;
  // slot occupation
  occupiedSlots: Set<number>;
  // rng seed for deterministic playback
  seed: number;
  // star rating computed at victory
  stars: number; // 0..3
}

export function createBattle(stage: Stage, squad: BattleHeroInstance[], startGold?: number, startEssence?: number, enemyBoost = 1.0): BattleState {
  const towers: BattleTower[] = [];
  return {
    enemies: [],
    towers,
    projectiles: [],
    particles: [],
    floatingTexts: [],
    stage,
    waveIndex: 0,
    waveStartTime: 0,
    waveSpawnQueue: [],
    allWavesCompleted: false,
    gold: startGold ?? stage.startGold,
    essence: startEssence ?? stage.startEssence,
    lives: 20,
    maxLives: 20,
    elapsed: 0,
    gameOver: false,
    victory: false,
    enemiesKilled: 0,
    totalGoldEarned: 0,
    combo: 0,
    comboTimer: 0,
    maxCombo: 0,
    comboKills: 0,
    lastStandActive: false,
    bossIntroActive: false,
    bossIntroTimer: 0,
    bossIntroName: "",
    shakeIntensity: 0,
    shakeTimer: 0,
    timeScale: 1,
    slowMoTimer: 0,
    occupiedSlots: new Set(),
    seed: Math.floor(Math.random() * 1000000),
    stars: 0,
  };
}

// Apply rune stats to a hero
export function computeRuneMods(runes: any[]): { damageMult: number; hpMult: number; attackSpeedMult: number; rangeMult: number; cooldownMult: number } {
  let damageMult = 1, hpMult = 1, attackSpeedMult = 1, rangeMult = 1, cooldownMult = 1;
  for (const r of runes) {
    if (!r) continue;
    damageMult *= 1 + (r.damagePct || 0) / 100;
    hpMult *= 1 + (r.hpPct || 0) / 100;
    attackSpeedMult *= 1 + (r.attackSpeedPct || 0) / 100;
    rangeMult *= 1 + (r.rangePct || 0) / 100;
    cooldownMult *= 1 - (r.cooldownPct || 0) / 100;
  }
  return { damageMult, hpMult, attackSpeedMult, rangeMult, cooldownMult };
}

export function placeTower(state: BattleState, heroInst: BattleHeroInstance, slotIndex: number): boolean {
  if (state.occupiedSlots.has(slotIndex)) return false;
  const slot = state.stage.slots[slotIndex];
  if (!slot) return false;
  // placement cost: 50 + rarity scaling
  const rarityCost = heroInst.heroDef.rarity === "legendary" ? 250 : heroInst.heroDef.rarity === "epic" ? 150 : heroInst.heroDef.rarity === "rare" ? 100 : 60;
  if (state.gold < rarityCost) return false;
  state.gold -= rarityCost;

  const mods = computeRuneMods(heroInst.runes);
  const levelMult = 1 + (heroInst.level - 1) * 0.08;
  // Apply Live Ops balance overrides (server-side remote config)
  const override = getBalanceOverride(heroInst.heroDef.id);
  const balanceMult = override.base_damage_multiplier ?? 1.0;
  // Rune scaling override — reduces effectiveness of runes for specific heroes (e.g. Zeus)
  const runeScaleOverride = override.rune_scaling_multiplier ?? 1.0;
  const effectiveDamageMult = 1 + (mods.damageMult - 1) * runeScaleOverride;

  state.towers.push({
    id: state.towers.length + 1,
    heroDef: heroInst.heroDef,
    level: heroInst.level,
    slotIndex,
    x: slot.x,
    y: slot.y,
    damage: Math.round(heroInst.heroDef.damage * levelMult * effectiveDamageMult * balanceMult),
    attackRange: Math.round(heroInst.heroDef.attackRange * mods.rangeMult),
    attackSpeed: heroInst.heroDef.attackSpeed * mods.attackSpeedMult,
    attackCooldown: 0,
    hp: Math.round(heroInst.heroDef.hp * levelMult * mods.hpMult),
    maxHp: Math.round(heroInst.heroDef.hp * levelMult * mods.hpMult),
    shield: 0,
    skillCooldown: 0,
    skillReadyAt: state.elapsed + 3, // initial 3s delay
    damageMult: effectiveDamageMult * balanceMult,
    hpMult: mods.hpMult,
    attackSpeedMult: mods.attackSpeedMult,
    rangeMult: mods.rangeMult,
    cooldownMult: mods.cooldownMult,
    damageBuffUntil: 0,
    damageBuffPct: 0,
    speedBuffUntil: 0,
    speedBuffPct: 0,
  });
  state.occupiedSlots.add(slotIndex);
  return true;
}

export function upgradeTower(state: BattleState, towerId: number): boolean {
  const t = state.towers.find((tw) => tw.id === towerId);
  if (!t) return false;
  const cost = 100 + t.level * 50;
  if (state.gold < cost) return false;
  state.gold -= cost;
  t.level += 1;
  t.damage = Math.round(t.damage * 1.15);
  t.attackRange = Math.round(t.attackRange * 1.05);
  t.attackSpeed *= 1.05;
  t.hp = Math.round(t.hp * 1.15);
  t.maxHp = Math.round(t.maxHp * 1.15);
  return true;
}

export function sellTower(state: BattleState, towerId: number): boolean {
  const idx = state.towers.findIndex((tw) => tw.id === towerId);
  if (idx < 0) return false;
  const t = state.towers[idx];
  const refund = Math.floor((100 + t.level * 50) * 0.5);
  state.gold += refund;
  state.occupiedSlots.delete(t.slotIndex);
  state.towers.splice(idx, 1);
  return true;
}

// Trigger a hero's active skill
export function triggerSkill(state: BattleState, towerId: number): boolean {
  const t = state.towers.find((tw) => tw.id === towerId);
  if (!t) return false;
  if (state.elapsed < t.skillReadyAt) return false;

  const skillCd = t.heroDef.skillCooldown * t.cooldownMult;
  t.skillReadyAt = state.elapsed + skillCd;

  const magnitude = t.heroDef.skillMagnitude;
  const effDamage = t.damage * magnitude * (1 + t.damageBuffPct);

  switch (t.heroDef.skillType) {
    case "chain_lightning": {
      // Hit up to 6 enemies in range
      const targets = enemiesInRange(state, t.x, t.y, t.attackRange * 1.5).slice(0, 6);
      let prev = { x: t.x, y: t.y };
      for (const e of targets) {
        const dmg = effDamage * (1 - (e.resist["lightning"] || 0));
        e.hp -= dmg;
        // create chain projectile
        state.projectiles.push({
          id: Date.now() + Math.random(),
          x: prev.x,
          y: prev.y,
          targetId: e.id,
          targetX: e.x,
          targetY: e.y,
          speed: 800,
          damage: dmg,
          color: "#FBBF24",
          element: "lightning",
        });
        prev = { x: e.x, y: e.y };
      }
      break;
    }
    case "single_nuke": {
      const target = enemiesInRange(state, t.x, t.y, t.attackRange).sort((a, b) => b.hp - a.hp)[0];
      if (target) {
        const dmg = effDamage * (1 - (target.resist["lightning"] || 0));
        target.hp -= dmg;
        state.projectiles.push({
          id: Date.now() + Math.random(),
          x: t.x, y: t.y,
          targetId: target.id,
          targetX: target.x, targetY: target.y,
          speed: 1000,
          damage: dmg,
          color: t.heroDef.color,
          element: t.heroDef.element,
        });
      }
      break;
    }
    case "aoe_petri": {
      // Stun all enemies in a cone (we'll just use radius here)
      const targets = enemiesInRange(state, t.x, t.y, t.attackRange * 1.4);
      for (const e of targets) {
        e.stunned = true;
        e.stunUntil = state.elapsed + 3;
      }
      break;
    }
    case "frost_nova": {
      const slowPct = magnitude;
      const targets = enemiesInRange(state, t.x, t.y, t.attackRange * 1.5);
      for (const e of targets) {
        e.slowPct = slowPct;
        e.slowUntil = state.elapsed + 4;
      }
      break;
    }
    case "multi_strike": {
      const targets = enemiesInRange(state, t.x, t.y, t.attackRange).slice(0, 5);
      for (const e of targets) {
        const dmg = effDamage * 0.6 * (1 - (e.resist[t.heroDef.element] || 0));
        e.hp -= dmg;
        state.projectiles.push({
          id: Date.now() + Math.random(),
          x: t.x, y: t.y,
          targetId: e.id,
          targetX: e.x, targetY: e.y,
          speed: 700,
          damage: dmg,
          color: t.heroDef.color,
          element: t.heroDef.element,
        });
      }
      break;
    }
    case "burst_charge": {
      const targets = enemiesInRange(state, t.x, t.y, t.attackRange * 1.5);
      for (const e of targets) {
        const dmg = effDamage * 0.7 * (1 - (e.resist[t.heroDef.element] || 0));
        e.hp -= dmg;
      }
      break;
    }
    case "heal_aoe": {
      const healAmt = magnitude * (1 + (t.level - 1) * 0.1);
      for (const tw of state.towers) {
        if (Math.hypot(tw.x - t.x, tw.y - t.y) <= 0.3) {
          tw.hp = Math.min(tw.maxHp, tw.hp + healAmt);
        }
      }
      break;
    }
    case "cleanse": {
      const healAmt = magnitude;
      for (const tw of state.towers) {
        if (Math.hypot(tw.x - t.x, tw.y - t.y) <= 0.3) {
          tw.hp = Math.min(tw.maxHp, tw.hp + healAmt);
          tw.shield = 0; // reset
        }
      }
      break;
    }
    case "shield_ally": {
      const shieldAmt = magnitude * (1 + (t.level - 1) * 0.1);
      for (const tw of state.towers) {
        if (Math.hypot(tw.x - t.x, tw.y - t.y) <= 0.3) {
          tw.shield += shieldAmt;
        }
      }
      // taunt: pull enemies in range to this tower
      const targets = enemiesInRange(state, t.x, t.y, t.attackRange * 1.5);
      for (const e of targets) {
        // dummy — just slow them so they cluster around the tank
        e.slowPct = 0.3;
        e.slowUntil = state.elapsed + 4;
      }
      break;
    }
    case "summon_blocker": {
      // Boost the tower's HP massively and add a taunt
      const hpBonus = magnitude * (1 + (t.level - 1) * 0.1);
      t.hp += hpBonus;
      t.maxHp += hpBonus;
      t.shield += hpBonus;
      break;
    }
    case "aoe_burn": {
      const dps = magnitude * (1 + (t.level - 1) * 0.05);
      const targets = enemiesInRange(state, t.x, t.y, t.attackRange * 1.5);
      for (const e of targets) {
        e.burnDps = dps;
        e.burnUntil = state.elapsed + 5;
      }
      break;
    }
    case "damage_buff": {
      const buffPct = magnitude;
      for (const tw of state.towers) {
        if (Math.hypot(tw.x - t.x, tw.y - t.y) <= 0.4) {
          tw.damageBuffPct = Math.max(tw.damageBuffPct, buffPct);
          tw.damageBuffUntil = Math.max(tw.damageBuffUntil, state.elapsed + 6);
        }
      }
      break;
    }
    case "speed_buff": {
      const buffPct = magnitude;
      for (const tw of state.towers) {
        if (Math.hypot(tw.x - t.x, tw.y - t.y) <= 0.4) {
          tw.speedBuffPct = Math.max(tw.speedBuffPct, buffPct);
          tw.speedBuffUntil = Math.max(tw.speedBuffUntil, state.elapsed + 5);
        }
      }
      break;
    }
    case "lifesteal_pulse": {
      const healAmt = magnitude * (1 + (t.level - 1) * 0.05);
      t.hp = Math.min(t.maxHp, t.hp + healAmt);
      const targets = enemiesInRange(state, t.x, t.y, t.attackRange * 1.2);
      for (const e of targets) {
        e.hp -= 150;
      }
      break;
    }
  }
  return true;
}

function enemiesInRange(state: BattleState, x: number, y: number, rangeNorm: number): BattleEnemy[] {
  // range is normalized 0..1; convert to canvas units (we'll keep normalized)
  return state.enemies.filter((e) => Math.hypot(e.x - x, e.y - y) <= rangeNorm);
}

// Update wave spawning
function updateWaveSpawning(state: BattleState, dt: number) {
  if (state.allWavesCompleted) return;

  // Start next wave if queue is empty and time elapsed
  if (state.waveSpawnQueue.length === 0) {
    if (state.waveIndex >= state.stage.waves.length) {
      state.allWavesCompleted = true;
      return;
    }
    const wave = state.stage.waves[state.waveIndex];
    if (state.elapsed >= state.waveStartTime + wave.delay) {
      // populate queue
      const waveStart = state.elapsed;
      let t = 0;
      for (const enemyGroup of wave.enemies) {
        for (let i = 0; i < enemyGroup.count; i++) {
          state.waveSpawnQueue.push({
            type: enemyGroup.type,
            spawnAt: waveStart + t,
          });
          t += wave.spawnInterval;
        }
      }
      state.waveIndex += 1;
      state.waveStartTime = state.elapsed;
    }
  }

  // Spawn from queue
  while (state.waveSpawnQueue.length > 0 && state.waveSpawnQueue[0].spawnAt <= state.elapsed) {
    const item = state.waveSpawnQueue.shift()!;
    spawnEnemy(state, item.type);
  }
}

// === Particle / floating-text helpers ===

function spawnParticles(state: BattleState, x: number, y: number, color: string, count: number, type: Particle["type"] = "spark") {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.05 + Math.random() * 0.15;
    state.particles.push({
      id: Math.random() * 1000000,
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      maxLife: 0.4 + Math.random() * 0.4,
      size: 2 + Math.random() * 3,
      color,
      type,
      rotation: Math.random() * Math.PI,
    });
  }
}

function spawnRing(state: BattleState, x: number, y: number, color: string, size: number = 30) {
  state.particles.push({
    id: Math.random() * 1000000,
    x, y,
    vx: 0, vy: 0,
    life: 1,
    maxLife: 0.4,
    size,
    color,
    type: "ring",
  });
}

function spawnLightningArc(state: BattleState, x1: number, y1: number, x2: number, y2: number, color: string) {
  // Approximate lightning with a few particles along the path
  const steps = 4;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const jitterX = (Math.random() - 0.5) * 0.03;
    const jitterY = (Math.random() - 0.5) * 0.03;
    state.particles.push({
      id: Math.random() * 1000000,
      x: x1 + (x2 - x1) * t + jitterX,
      y: y1 + (y2 - y1) * t + jitterY,
      vx: 0, vy: 0,
      life: 1,
      maxLife: 0.2,
      size: 4,
      color,
      type: "lightning",
    });
  }
}

function spawnFloatingText(state: BattleState, x: number, y: number, text: string, color: string, size: number = 14, isCrit: boolean = false) {
  state.floatingTexts.push({
    id: Math.random() * 1000000,
    x, y,
    vy: -0.02,
    text,
    color,
    life: 1,
    maxLife: 0.9,
    size,
    isCrit,
  });
}

function addScreenShake(state: BattleState, intensity: number, duration: number) {
  state.shakeIntensity = Math.max(state.shakeIntensity, intensity);
  state.shakeTimer = Math.max(state.shakeTimer, duration);
}

function triggerSlowMo(state: BattleState, duration: number, scale: number = 0.3) {
  state.timeScale = scale;
  state.slowMoTimer = Math.max(state.slowMoTimer, duration);
}

// === Enemy update with combo + last stand + boss intro ===

function updateEnemies(state: BattleState, dt: number) {
  const path = state.stage.path;

  // Update last stand
  state.lastStandActive = state.lives === 1 && !state.gameOver;

  for (const e of state.enemies) {
    // burn damage
    if (state.elapsed < e.burnUntil && e.burnDps > 0) {
      e.hp -= e.burnDps * dt;
      // small burn particle
      if (Math.random() < 0.3) {
        spawnParticles(state, e.x, e.y, "#F87171", 1, "smoke");
      }
    }
    // update slow
    if (state.elapsed > e.slowUntil) e.slowPct = 0;
    if (state.elapsed > e.stunUntil) e.stunned = false;

    if (e.stunned) continue;

    // Last stand: if down to 1 life, all enemies slow 30%
    const lastStandSlow = state.lastStandActive ? 0.3 : 0;

    // move along path
    if (e.pathIndex >= path.length - 1) {
      // reached end
      state.lives -= 1;
      e.hp = 0; // remove
      // screen shake on life loss
      addScreenShake(state, 8, 0.3);
      spawnFloatingText(state, e.x, e.y, "-1 LIFE", "#EF4444", 18, true);
      // reset combo on life loss
      state.combo = 0;
      state.comboKills = 0;
      state.comboTimer = 0;
      if (state.lives <= 0) {
        state.gameOver = true;
      }
      continue;
    }
    const next = path[e.pathIndex + 1];
    const dx = next.x - e.x;
    const dy = next.y - e.y;
    const dist = Math.hypot(dx, dy);
    const speed = e.baseSpeed * (1 - Math.max(e.slowPct, lastStandSlow));
    const move = speed * dt;
    if (move >= dist) {
      e.x = next.x;
      e.y = next.y;
      e.pathIndex += 1;
    } else {
      e.x += (dx / dist) * move;
      e.y += (dy / dist) * move;
    }
  }

  // Remove dead enemies + grant gold + combo + particles
  state.enemies = state.enemies.filter((e) => {
    if (e.hp <= 0) {
      // Combo system: increment combo, refresh combo timer (3 seconds)
      state.comboKills += 1;
      state.combo += 1;
      state.maxCombo = Math.max(state.maxCombo, state.combo);
      state.comboTimer = 3.0;

      // Combo multiplier: every 5 kills in combo window = +50% gold
      const comboMult = 1 + Math.floor(state.combo / 5) * 0.5;
      const goldGained = Math.floor(e.goldReward * comboMult);
      state.gold += goldGained;
      state.totalGoldEarned += goldGained;
      state.enemiesKilled += 1;

      // Death particles — color matches enemy
      const isBoss = e.type.startsWith("boss_");
      const particleCount = isBoss ? 30 : 6;
      spawnParticles(state, e.x, e.y, e.color, particleCount, isBoss ? "shard" : "spark");
      spawnRing(state, e.x, e.y, e.color, isBoss ? 80 : 25);

      // Floating gold text
      spawnFloatingText(state, e.x, e.y, `+${goldGained}`, "#FBBF24", isBoss ? 22 : 13);

      // Combo text every 5
      if (state.combo > 0 && state.combo % 5 === 0) {
        spawnFloatingText(state, 0.5, 0.4, `${state.combo} COMBO!`, "#F59E0B", 32, true);
        addScreenShake(state, 3, 0.15);
      }

      // Boss death = slow-mo + big shake
      if (isBoss) {
        triggerSlowMo(state, 1.5, 0.25);
        addScreenShake(state, 20, 0.8);
        spawnFloatingText(state, e.x, e.y, "BOSS DEFEATED!", "#FBBF24", 28, true);
      }

      return false;
    }
    return true;
  });
}

// === Tower update with hit flashes + crit ===

function updateTowers(state: BattleState, dt: number) {
  for (const t of state.towers) {
    // tick attack cooldown
    t.attackCooldown -= dt;
    if (t.attackCooldown <= 0) {
      // find target
      const target = findTarget(state, t);
      if (target) {
        const element = t.heroDef.element;
        // Crit chance: 15%, deals 2x damage
        const isCrit = Math.random() < 0.15;
        const critMult = isCrit ? 2 : 1;
        const dmg = t.damage * critMult * (1 + (state.elapsed < t.damageBuffUntil ? t.damageBuffPct : 0)) * (1 - (target.resist[element] || 0));
        target.hp -= dmg;
        // apply on-hit
        if (element === "frost") {
          target.slowPct = Math.max(target.slowPct, 0.3);
          target.slowUntil = state.elapsed + 2;
        } else if (element === "fire") {
          target.burnDps = Math.max(target.burnDps, t.damage * 0.2);
          target.burnUntil = state.elapsed + 3;
        }
        // create projectile for visual
        state.projectiles.push({
          id: Date.now() + Math.random(),
          x: t.x, y: t.y,
          targetId: target.id,
          targetX: target.x, targetY: target.y,
          speed: 500,
          damage: dmg,
          color: ELEMENT_COLOR[element as keyof typeof ELEMENT_COLOR] || t.heroDef.color,
          element,
          trail: [],
        });
        const attackSpeed = t.attackSpeed * (state.elapsed < t.speedBuffUntil ? (1 + t.speedBuffPct) : 1);
        t.attackCooldown = 1 / attackSpeed;
      }
    }
  }
}

function findTarget(state: BattleState, t: BattleTower): BattleEnemy | null {
  let best: BattleEnemy | null = null;
  let bestProgress = -1;
  const rangeNorm = t.attackRange / 700;
  for (const e of state.enemies) {
    const dist = Math.hypot(e.x - t.x, e.y - t.y);
    if (dist <= rangeNorm) {
      const progress = e.pathIndex + (1 - Math.hypot(state.stage.path[e.pathIndex + 1]?.x - e.x, state.stage.path[e.pathIndex + 1]?.y - e.y) || 0);
      if (progress > bestProgress) {
        bestProgress = progress;
        best = e;
      }
    }
  }
  return best;
}

// === Projectile update with hit effects ===

function updateProjectiles(state: BattleState, dt: number) {
  for (const p of state.projectiles) {
    // Update trail
    if (!p.trail) p.trail = [];
    p.trail.push({ x: p.x, y: p.y, alpha: 1 });
    if (p.trail.length > 8) p.trail.shift();
    for (const t of p.trail) t.alpha *= 0.85;

    const dx = p.targetX - p.x;
    const dy = p.targetY - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.02) {
      // hit — spawn impact particles + floating damage
      spawnParticles(state, p.x, p.y, p.color, 4, "spark");
      // floating damage number (only for non-zero damage)
      if (p.damage > 5) {
        const isCrit = p.damage > 100; // approx
        spawnFloatingText(state, p.x, p.y, `${Math.round(p.damage)}`, p.color, isCrit ? 18 : 12, isCrit);
      }
      // Lightning chain visual
      if (p.element === "lightning") {
        spawnLightningArc(state, p.x, p.y, p.targetX, p.targetY, p.color);
      }
      p.targetId = -1; // mark for removal
    } else {
      const move = p.speed / 700 * dt;
      p.x += (dx / dist) * move;
      p.y += (dy / dist) * move;
    }
  }
  state.projectiles = state.projectiles.filter((p) => p.targetId !== -1 && p.targetId !== null);
}

// === Particle / floating-text updaters ===

function updateParticles(state: BattleState, dt: number) {
  for (const p of state.particles) {
    p.life -= dt / p.maxLife;
    if (p.type === "spark" || p.type === "shard" || p.type === "smoke") {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 0.5 * dt; // gravity
      p.vx *= 0.96;
    } else if (p.type === "ring") {
      // expanding ring — increase size as life decreases
      // (handled in render)
    }
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  for (const ft of state.floatingTexts) {
    ft.life -= dt / ft.maxLife;
    ft.y += ft.vy * dt;
    ft.vy *= 0.96;
  }
  state.floatingTexts = state.floatingTexts.filter((ft) => ft.life > 0);
}

// === Wave spawning with boss intro ===

function spawnEnemy(state: BattleState, type: string) {
  const def = ENEMY_TYPES[type];
  if (!def) return;
  const path = state.stage.path;
  const start = path[0];

  // Boss intro cinematic
  if (type.startsWith("boss_")) {
    state.bossIntroActive = true;
    state.bossIntroTimer = 2.5;
    state.bossIntroName = def.name;
    addScreenShake(state, 5, 0.5);
  }

  // Spawn portal particles
  spawnParticles(state, start.x, start.y, def.color, 8, "smoke");
  spawnRing(state, start.x, start.y, def.color, 30);

  const enemy: BattleEnemy = {
    id: Date.now() + Math.random() * 1000,
    type,
    hp: def.hp,
    maxHp: def.hp,
    speed: def.speed / 1000,
    baseSpeed: def.speed / 1000,
    damage: def.damage,
    resist: { ...def.resist },
    color: def.color,
    size: def.size,
    goldReward: def.goldReward,
    pathIndex: 0,
    x: start.x,
    y: start.y,
    slowPct: 0,
    slowUntil: 0,
    burnDps: 0,
    burnUntil: 0,
    stunned: false,
    stunUntil: 0,
  };
  state.enemies.push(enemy);
}

// === Main battle update ===

export function updateBattle(state: BattleState, rawDt: number) {
  if (state.gameOver || state.victory) return;

  // Slow-motion: scale dt
  let dt = rawDt;
  if (state.slowMoTimer > 0) {
    state.slowMoTimer -= rawDt;
    dt = rawDt * state.timeScale;
    if (state.slowMoTimer <= 0) {
      state.timeScale = 1;
    }
  }

  // Boss intro: freeze time during intro
  if (state.bossIntroActive) {
    state.bossIntroTimer -= rawDt;
    if (state.bossIntroTimer <= 0) {
      state.bossIntroActive = false;
    } else {
      // Still update particles + floating text + screen shake during intro, but not enemies
      state.elapsed += rawDt * 0.1; // slow time
      updateParticles(state, rawDt);
      if (state.shakeTimer > 0) {
        state.shakeTimer -= rawDt;
        if (state.shakeTimer <= 0) state.shakeIntensity = 0;
      }
      return;
    }
  }

  state.elapsed += dt;

  // Combo timer
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) {
      state.combo = 0;
      state.comboKills = 0;
    }
  }

  // Screen shake decay
  if (state.shakeTimer > 0) {
    state.shakeTimer -= dt;
    if (state.shakeTimer <= 0) state.shakeIntensity = 0;
  }

  updateWaveSpawning(state, dt);
  updateEnemies(state, dt);
  updateTowers(state, dt);
  updateProjectiles(state, dt);
  updateParticles(state, dt);

  // Victory condition
  if (state.allWavesCompleted && state.enemies.length === 0 && state.waveIndex >= state.stage.waves.length) {
    state.victory = true;
    // Compute star rating
    const livesPct = state.lives / state.maxLives;
    let stars = 1; // base for completing
    if (livesPct >= 0.75) stars = 3;
    else if (livesPct >= 0.5) stars = 2;
    // Bonus star for high combo (only if not already 3)
    if (stars < 3 && state.maxCombo >= 20) stars = Math.min(3, stars + 1);
    state.stars = stars;
    // Victory particles
    for (let i = 0; i < 50; i++) {
      spawnParticles(state, 0.3 + Math.random() * 0.4, 0.3 + Math.random() * 0.4, ["#FBBF24", "#A855F7", "#34D399"][i % 3], 1, "spark");
    }
    addScreenShake(state, 6, 0.4);
  }
}
