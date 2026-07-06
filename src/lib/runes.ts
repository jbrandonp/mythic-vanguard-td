// Project Apothica — Rune system
// Readable descriptive effects per Sanguo TD design.

export type RuneCategory = "control" | "burst" | "sustain";

export interface RuneDef {
  id: string;
  name: string;
  category: RuneCategory;
  rarity: "common" | "rare" | "epic" | "legendary";
  description: string;
  damagePct: number;
  hpPct: number;
  attackSpeedPct: number;
  rangePct: number;
  cooldownPct: number;
}

export const RUNE_POOL: RuneDef[] = [
  // === CONTROL ===
  {
    id: "rune_frozen_chains",
    name: "Frozen Chains",
    category: "control",
    rarity: "epic",
    description: "Reduces enemy movement speed by 20% when hit. +10% range.",
    damagePct: 0,
    hpPct: 0,
    attackSpeedPct: 0,
    rangePct: 10,
    cooldownPct: 5,
  },
  {
    id: "rune_petrifying_gaze",
    name: "Petrifying Sigil",
    category: "control",
    rarity: "legendary",
    description: "Skills apply a 0.5s stun. -10% skill cooldown.",
    damagePct: 0,
    hpPct: 0,
    attackSpeedPct: 0,
    rangePct: 0,
    cooldownPct: 10,
  },
  {
    id: "rune_slow_aura",
    name: "Glacial Aura",
    category: "control",
    rarity: "rare",
    description: "Enemies in range are slowed by 10%. +5% range.",
    damagePct: 0,
    hpPct: 0,
    attackSpeedPct: 0,
    rangePct: 5,
    cooldownPct: 0,
  },
  {
    id: "rune_binding_light",
    name: "Binding Light",
    category: "control",
    rarity: "common",
    description: "+5% range. -3% skill cooldown.",
    damagePct: 0,
    hpPct: 0,
    attackSpeedPct: 0,
    rangePct: 5,
    cooldownPct: 3,
  },
  // === BURST ===
  {
    id: "rune_fury_brand",
    name: "Fury Brand",
    category: "burst",
    rarity: "legendary",
    description: "+35% damage. -10% HP. Glass cannon rune.",
    damagePct: 35,
    hpPct: -10,
    attackSpeedPct: 0,
    rangePct: 0,
    cooldownPct: 0,
  },
  {
    id: "rune_overload",
    name: "Arcane Overload",
    category: "burst",
    rarity: "epic",
    description: "+25% damage. +15% attack speed.",
    damagePct: 25,
    hpPct: 0,
    attackSpeedPct: 15,
    rangePct: 0,
    cooldownPct: 0,
  },
  {
    id: "rune_sharp_edge",
    name: "Sharpened Edge",
    category: "burst",
    rarity: "rare",
    description: "+15% damage.",
    damagePct: 15,
    hpPct: 0,
    attackSpeedPct: 0,
    rangePct: 0,
    cooldownPct: 0,
  },
  {
    id: "rune_minor_power",
    name: "Minor Power Shard",
    category: "burst",
    rarity: "common",
    description: "+8% damage.",
    damagePct: 8,
    hpPct: 0,
    attackSpeedPct: 0,
    rangePct: 0,
    cooldownPct: 0,
  },
  // === SUSTAIN ===
  {
    id: "rune_aegis_plating",
    name: "Aegis Plating",
    category: "sustain",
    rarity: "legendary",
    description: "+50% HP. -10% damage. For frontline tanks.",
    damagePct: -10,
    hpPct: 50,
    attackSpeedPct: 0,
    rangePct: 0,
    cooldownPct: 0,
  },
  {
    id: "rune_vital_spring",
    name: "Vital Spring",
    category: "sustain",
    rarity: "epic",
    description: "+30% HP. +10% cooldown reduction.",
    damagePct: 0,
    hpPct: 30,
    attackSpeedPct: 0,
    rangePct: 0,
    cooldownPct: 10,
  },
  {
    id: "rune_sturdy",
    name: "Sturdy Form",
    category: "sustain",
    rarity: "rare",
    description: "+18% HP.",
    damagePct: 0,
    hpPct: 18,
    attackSpeedPct: 0,
    rangePct: 0,
    cooldownPct: 0,
  },
  {
    id: "rune_minor_vitality",
    name: "Minor Vitality",
    category: "sustain",
    rarity: "common",
    description: "+8% HP.",
    damagePct: 0,
    hpPct: 8,
    attackSpeedPct: 0,
    rangePct: 0,
    cooldownPct: 0,
  },
];

export const RUNE_BY_ID: Record<string, RuneDef> = Object.fromEntries(
  RUNE_POOL.map((r) => [r.id, r]),
);

export const RUNE_CATEGORY_LABEL: Record<RuneCategory, string> = {
  control: "Control",
  burst: "Burst",
  sustain: "Sustain",
};

export const RUNE_CATEGORY_COLOR: Record<RuneCategory, string> = {
  control: "#60A5FA",
  burst: "#F87171",
  sustain: "#34D399",
};
