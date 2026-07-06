"use client";
import { useGameStore } from "@/lib/store";
import { useState } from "react";
import { HEROES, HERO_BY_ID, RARITY_COLORS, ROLE_LABEL, ELEMENT_LABEL, ELEMENT_COLOR, ELEMENT_ICON, Role } from "@/lib/heroes";
import { BackButton } from "@/components/game/BackButton";
import { HeroPortrait } from "@/components/game/HeroPortrait";

const ROLE_ICONS: Record<Role, string> = {
  tank: "🛡",
  magic_dps: "⚔",
  healer: "✚",
  buffer: "✦",
};

const ROLE_COLORS: Record<Role, string> = {
  tank: "#3B82F6",
  magic_dps: "#EF4444",
  healer: "#34D399",
  buffer: "#FBBF24",
};

export function SquadScreen() {
  const player = useGameStore((s) => s.player);
  const heroes = useGameStore((s) => s.heroes);
  const setScreen = useGameStore((s) => s.setScreen);
  const selectedSquadHeroIds = useGameStore((s) => s.selectedSquadHeroIds);
  const setSelectedSquad = useGameStore((s) => s.setSelectedSquad);
  const battleMode = useGameStore((s) => s.battleMode);
  const showToast = useGameStore((s) => s.showToast);

  const [slots, setSlots] = useState<string[]>(selectedSquadHeroIds.length === 5 ? selectedSquadHeroIds : []);
  const [filter, setFilter] = useState<"all" | Role>("all");

  if (!player) return null;

  const ownedHeroTemplateIds = new Set(heroes.map((h) => h.heroId));
  let ownedHeroes = HEROES.filter((h) => ownedHeroTemplateIds.has(h.id));
  if (filter !== "all") ownedHeroes = ownedHeroes.filter((h) => h.role === filter);

  const toggleSlot = (heroId: string) => {
    if (slots.includes(heroId)) {
      setSlots(slots.filter((s) => s !== heroId));
    } else if (slots.length < 5) {
      setSlots([...slots, heroId]);
    } else {
      showToast("Squad full (5/5) — remove a hero first", "info");
    }
  };

  const startBattle = () => {
    if (slots.length !== 5) {
      showToast("Select 5 heroes for your squad", "error");
      return;
    }
    const roles = slots.map((id) => HERO_BY_ID[id]?.role);
    const hasTank = roles.includes("tank");
    const hasDps = roles.includes("magic_dps");
    const hasSupport = roles.includes("healer") || roles.includes("buffer");
    if (!hasTank || !hasDps || !hasSupport) {
      showToast("Tip: balanced squads need 1 Tank, 1 DPS, 1 Healer/Support", "info");
    }
    setSelectedSquad(slots);
    setScreen("battle");
  };

  // Squad stats
  const squadPower = slots.reduce((sum, id) => {
    const h = HERO_BY_ID[id];
    if (!h) return sum;
    const mult = h.rarity === "legendary" ? 1.0 : h.rarity === "epic" ? 0.85 : h.rarity === "rare" ? 0.7 : 0.55;
    return sum + (h.hp * 0.4 + h.damage * 4 + h.attackRange * 1.5 + h.attackSpeed * 80) * mult;
  }, 0);

  return (
    <div className="flex-1 overflow-y-auto relative">
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950 to-slate-900" />
      <div className="relative z-10 max-w-5xl mx-auto px-4 py-6 space-y-4">
        <BackButton to={battleMode === "campaign" ? "campaign" : "tower_climb"} />

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black">Select Squad</h1>
            <p className="text-xs text-slate-400 mt-0.5">Choose 5 heroes · MMO trinity recommended</p>
          </div>
          <button
            onClick={startBattle}
            disabled={slots.length !== 5}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-purple-600 text-white font-bold text-sm hover:from-amber-400 hover:to-purple-500 disabled:opacity-40 disabled:cursor-not-allowed transition shadow-lg"
          >
            {slots.length === 5 ? "⚔ Deploy" : `${5 - slots.length} more`}
          </button>
        </div>

        {/* Squad slots */}
        <div className="rounded-2xl bg-slate-900/60 backdrop-blur-sm border border-slate-700/50 p-4">
          <div className="grid grid-cols-5 gap-2">
            {[0, 1, 2, 3, 4].map((i) => {
              const hero = slots[i] ? HERO_BY_ID[slots[i]] : null;
              const owned = hero ? heroes.find((h) => h.heroId === hero.id) : null;
              return (
                <button
                  key={i}
                  onClick={() => hero && toggleSlot(hero.id)}
                  className={`aspect-[3/4] rounded-xl border-2 flex flex-col items-center justify-center p-2 transition ${
                    hero ? "bg-slate-800/80 hover:scale-105 cursor-pointer" : "bg-slate-950/50 border-dashed border-slate-700"
                  }`}
                  style={hero ? { borderColor: RARITY_COLORS[hero.rarity] } : {}}
                >
                  {hero ? (
                    <>
                      <div className="w-full aspect-square rounded-lg overflow-hidden border-2 mb-1" style={{ borderColor: RARITY_COLORS[hero.rarity] }}>
                        <HeroPortrait heroId={hero.id} name={hero.name} color={hero.color} size={64} />
                      </div>
                      <div className="text-[10px] font-bold truncate w-full text-center">{hero.name}</div>
                      <div className="flex items-center gap-1 text-[9px]" style={{ color: ROLE_COLORS[hero.role] }}>
                        <span>{ROLE_ICONS[hero.role]}</span>
                        <span>{ROLE_LABEL[hero.role]}</span>
                      </div>
                      <div className="text-[9px] text-slate-500">Lv {owned?.level || 1}</div>
                    </>
                  ) : (
                    <>
                      <div className="text-2xl text-slate-700 mb-1">+</div>
                      <div className="text-[10px] text-slate-600">Slot {i + 1}</div>
                    </>
                  )}
                </button>
              );
            })}
          </div>

          {/* Squad stats */}
          {slots.length > 0 && (
            <div className="mt-3 pt-3 border-t border-slate-700/50 grid grid-cols-4 gap-2 text-center text-xs">
              <div>
                <div className="text-[10px] text-slate-500">POWER</div>
                <div className="text-amber-400 font-bold">{Math.round(squadPower).toLocaleString()}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">TANKS</div>
                <div className="text-blue-400 font-bold">{slots.filter((id) => HERO_BY_ID[id]?.role === "tank").length}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">DPS</div>
                <div className="text-red-400 font-bold">{slots.filter((id) => HERO_BY_ID[id]?.role === "magic_dps").length}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">SUPPORT</div>
                <div className="text-emerald-400 font-bold">{slots.filter((id) => ["healer", "buffer"].includes(HERO_BY_ID[id]?.role || "")).length}</div>
              </div>
            </div>
          )}
        </div>

        {/* Role filter */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button
            onClick={() => setFilter("all")}
            className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
              filter === "all" ? "bg-amber-500 text-slate-950" : "bg-slate-800/60 text-slate-300 hover:bg-slate-700"
            }`}
          >
            All ({HEROES.filter((h) => ownedHeroTemplateIds.has(h.id)).length})
          </button>
          {(["tank", "magic_dps", "healer", "buffer"] as Role[]).map((r) => {
            const count = HEROES.filter((h) => ownedHeroTemplateIds.has(h.id) && h.role === r).length;
            return (
              <button
                key={r}
                onClick={() => setFilter(r)}
                className={`flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                  filter === r ? "text-slate-950" : "bg-slate-800/60 text-slate-300 hover:bg-slate-700"
                }`}
                style={filter === r ? { background: ROLE_COLORS[r] } : {}}
              >
                {ROLE_ICONS[r]} {ROLE_LABEL[r]} ({count})
              </button>
            );
          })}
        </div>

        {/* Owned heroes */}
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
          {ownedHeroes.map((hero) => {
            const owned = heroes.find((h) => h.heroId === hero.id);
            const selected = slots.includes(hero.id);
            return (
              <button
                key={hero.id}
                onClick={() => toggleSlot(hero.id)}
                className={`text-left rounded-xl border-2 p-2 transition ${
                  selected ? "scale-95 ring-2 ring-amber-400" : "hover:scale-[1.04]"
                }`}
                style={{
                  borderColor: selected ? RARITY_COLORS[hero.rarity] : "rgba(100,116,139,0.3)",
                  background: `linear-gradient(to bottom, ${hero.color}25, #0f172a 75%)`,
                }}
              >
                <div className="aspect-square rounded-lg overflow-hidden border-2 mb-1.5 relative" style={{ borderColor: RARITY_COLORS[hero.rarity] }}>
                  <HeroPortrait heroId={hero.id} name={hero.name} color={hero.color} size={80} />
                  {/* Element icon overlay */}
                  <div className="absolute bottom-1 right-1 h-5 w-5 rounded-full bg-black/70 flex items-center justify-center text-[10px]" style={{ color: ELEMENT_COLOR[hero.element] }}>
                    {ELEMENT_ICON[hero.element]}
                  </div>
                  {/* Level badge */}
                  <div className="absolute top-1 left-1 px-1 py-0.5 rounded bg-black/70 text-[9px] font-bold text-amber-400">
                    Lv {owned?.level || 1}
                  </div>
                  {selected && (
                    <div className="absolute inset-0 bg-amber-500/20 flex items-center justify-center">
                      <div className="h-6 w-6 rounded-full bg-amber-500 flex items-center justify-center text-slate-950 font-bold text-xs">✓</div>
                    </div>
                  )}
                </div>
                <div className="font-bold text-[11px] truncate">{hero.name}</div>
                <div className="flex items-center justify-between text-[9px]">
                  <span style={{ color: ROLE_COLORS[hero.role] }}>{ROLE_ICONS[hero.role]} {ROLE_LABEL[hero.role].split(" ")[0]}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
