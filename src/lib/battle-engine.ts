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
}

export interface BattleState {
  enemies: BattleEnemy[];
  towers: BattleTower[];
  projectiles: Projectile[];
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
  // slot occupation
  occupiedSlots: Set<number>;
  // rng seed for deterministic playback
  seed: number;
}

export function createBattle(stage: Stage, squad: BattleHeroInstance[], startGold?: number, startEssence?: number, enemyBoost = 1.0): BattleState {
  const towers: BattleTower[] = [];
  return {
    enemies: [],
    towers,
    projectiles: [],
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
    occupiedSlots: new Set(),
    seed: Math.floor(Math.random() * 1000000),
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

function spawnEnemy(state: BattleState, type: string) {
  const def = ENEMY_TYPES[type];
  if (!def) return;
  const path = state.stage.path;
  const start = path[0];
  const enemy: BattleEnemy = {
    id: Date.now() + Math.random() * 1000,
    type,
    hp: def.hp,
    maxHp: def.hp,
    speed: def.speed / 1000, // normalize (path is 0..1, speed in units/sec)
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

function updateEnemies(state: BattleState, dt: number) {
  const path = state.stage.path;
  for (const e of state.enemies) {
    // burn damage
    if (state.elapsed < e.burnUntil && e.burnDps > 0) {
      e.hp -= e.burnDps * dt;
    }
    // update slow
    if (state.elapsed > e.slowUntil) e.slowPct = 0;
    if (state.elapsed > e.stunUntil) e.stunned = false;

    if (e.stunned) continue;

    // move along path
    if (e.pathIndex >= path.length - 1) {
      // reached end
      state.lives -= 1;
      e.hp = 0; // remove
      if (state.lives <= 0) {
        state.gameOver = true;
      }
      continue;
    }
    const next = path[e.pathIndex + 1];
    const dx = next.x - e.x;
    const dy = next.y - e.y;
    const dist = Math.hypot(dx, dy);
    const speed = e.baseSpeed * (1 - e.slowPct);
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

  // Remove dead enemies + grant gold
  state.enemies = state.enemies.filter((e) => {
    if (e.hp <= 0) {
      state.gold += e.goldReward;
      state.totalGoldEarned += e.goldReward;
      state.enemiesKilled += 1;
      return false;
    }
    return true;
  });
}

function updateTowers(state: BattleState, dt: number) {
  for (const t of state.towers) {
    // tick attack cooldown
    t.attackCooldown -= dt;
    if (t.attackCooldown <= 0) {
      // find target
      const target = findTarget(state, t);
      if (target) {
        const element = t.heroDef.element;
        const dmg = t.damage * (1 + (state.elapsed < t.damageBuffUntil ? t.damageBuffPct : 0)) * (1 - (target.resist[element] || 0));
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
        });
        const attackSpeed = t.attackSpeed * (state.elapsed < t.speedBuffUntil ? (1 + t.speedBuffPct) : 1);
        t.attackCooldown = 1 / attackSpeed;
      }
    }
  }
}

function findTarget(state: BattleState, t: BattleTower): BattleEnemy | null {
  // First enemy in range (closest to end)
  let best: BattleEnemy | null = null;
  let bestProgress = -1;
  for (const e of state.enemies) {
    const dist = Math.hypot(e.x - t.x, e.y - t.y);
    if (dist <= t.attackRange / 1000) { // range is in "canvas units" ~ but tower.attackRange is bigger numbers
      // Use direct comparison since attackRange ~100-220 and tower positions are 0..1
      // Actually we need consistent scaling. Tower x/y are normalized 0..1; attackRange is in pixel-like units.
      // Convert: 1.0 normalized = ~700px (canvas width). So range/700 is the normalized threshold.
      const rangeNorm = t.attackRange / 700;
      if (dist <= rangeNorm) {
        const progress = e.pathIndex + (1 - Math.hypot(state.stage.path[e.pathIndex + 1]?.x - e.x, state.stage.path[e.pathIndex + 1]?.y - e.y) || 0);
        if (progress > bestProgress) {
          bestProgress = progress;
          best = e;
        }
      }
    }
  }
  return best;
}

function updateProjectiles(state: BattleState, dt: number) {
  for (const p of state.projectiles) {
    const dx = p.targetX - p.x;
    const dy = p.targetY - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.02) {
      // hit
      p.targetId = -1; // mark for removal
    } else {
      const move = p.speed / 700 * dt;
      p.x += (dx / dist) * move;
      p.y += (dy / dist) * move;
    }
  }
  state.projectiles = state.projectiles.filter((p) => p.targetId !== -1 && p.targetId !== null);
}

export function updateBattle(state: BattleState, dt: number) {
  if (state.gameOver || state.victory) return;
  state.elapsed += dt;
  updateWaveSpawning(state, dt);
  updateEnemies(state, dt);
  updateTowers(state, dt);
  updateProjectiles(state, dt);

  // Victory condition
  if (state.allWavesCompleted && state.enemies.length === 0 && state.waveIndex >= state.stage.waves.length) {
    state.victory = true;
  }
}
