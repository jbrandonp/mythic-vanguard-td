"use client";
import { useGameStore } from "@/lib/store";
import { useState } from "react";
import { HEROES, HERO_BY_ID, RARITY_COLORS, PANtheon_LABEL, ROLE_LABEL, ELEMENT_LABEL, ELEMENT_COLOR } from "@/lib/heroes";
import { BackButton } from "@/components/game/BackButton";
import { HeroPortrait } from "@/components/game/HeroPortrait";

export function SquadScreen() {
  const player = useGameStore((s) => s.player);
  const heroes = useGameStore((s) => s.heroes);
  const setScreen = useGameStore((s) => s.setScreen);
  const selectedSquadHeroIds = useGameStore((s) => s.selectedSquadHeroIds);
  const setSelectedSquad = useGameStore((s) => s.setSelectedSquad);
  const battleMode = useGameStore((s) => s.battleMode);
  const showToast = useGameStore((s) => s.showToast);

  // Use selectedSquadHeroIds as instance-ids; but we want template ids
  // Actually selectedSquadHeroIds holds template ids (heroId)
  const [slots, setSlots] = useState<string[]>(selectedSquadHeroIds.length === 5 ? selectedSquadHeroIds : []);

  if (!player) return null;

  // Group owned heroes by pantheon for display
  const ownedHeroTemplateIds = new Set(heroes.map((h) => h.heroId));
  const ownedHeroes = HEROES.filter((h) => ownedHeroTemplateIds.has(h.id));

  const toggleSlot = (heroId: string) => {
    if (slots.includes(heroId)) {
      setSlots(slots.filter((s) => s !== heroId));
    } else if (slots.length < 5) {
      setSlots([...slots, heroId]);
    } else {
      showToast("Squad is full (5/5). Remove a hero first.", "info");
    }
  };

  const startBattle = () => {
    if (slots.length !== 5) {
      showToast("Select 5 heroes for your squad.", "error");
      return;
    }
    // Validate trinity composition
    const roles = slots.map((id) => HERO_BY_ID[id]?.role);
    const hasTank = roles.includes("tank");
    const hasDps = roles.includes("magic_dps");
    const hasSupport = roles.includes("healer") || roles.includes("buffer");
    if (!hasTank || !hasDps || !hasSupport) {
      showToast("Recommended: at least 1 Tank, 1 DPS, 1 Healer/Support.", "info");
      // allow anyway
    }
    setSelectedSquad(slots);
    setScreen("battle");
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-6xl mx-auto px-4 py-6 space-y-4">
        <BackButton to={battleMode === "campaign" ? "campaign" : "tower_climb"} />
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Select Squad (5)</h1>
          <button
            onClick={startBattle}
            disabled={slots.length !== 5}
            className="px-4 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-purple-600 text-white font-bold text-sm hover:from-amber-400 hover:to-purple-500 disabled:opacity-50 transition"
          >
            {slots.length === 5 ? "Deploy Squad →" : `Select ${5 - slots.length} more`}
          </button>
        </div>

        {/* Squad preview */}
        <div className="grid grid-cols-5 gap-2 rounded-xl bg-slate-900/60 border border-slate-700/50 p-3">
          {[0, 1, 2, 3, 4].map((i) => {
            const hero = slots[i] ? HERO_BY_ID[slots[i]] : null;
            return (
              <div key={i} className={`aspect-square rounded-lg border-2 flex flex-col items-center justify-center p-2 ${hero ? "bg-slate-800/80" : "bg-slate-950/50 border-dashed border-slate-700"}`} style={hero ? { borderColor: RARITY_COLORS[hero.rarity] } : {}}>
                {hero ? (
                  <>
                    <div className="h-12 w-12 rounded-lg overflow-hidden border-2 mb-1" style={{ borderColor: RARITY_COLORS[hero.rarity] }}>
                      <HeroPortrait heroId={hero.id} name={hero.name} color={hero.color} size={48} />
                    </div>
                    <div className="text-[10px] font-semibold truncate w-full text-center">{hero.name}</div>
                    <div className="text-[9px] text-slate-400">{ROLE_LABEL[hero.role]}</div>
                  </>
                ) : (
                  <div className="text-slate-600 text-xs">Slot {i + 1}</div>
                )}
              </div>
            );
          })}
        </div>

        {/* Owned heroes */}
        <div>
          <h2 className="text-sm font-semibold text-slate-300 mb-2">Owned Heroes ({ownedHeroes.length})</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
            {ownedHeroes.map((hero) => {
              const owned = heroes.find((h) => h.heroId === hero.id);
              const selected = slots.includes(hero.id);
              return (
                <button
                  key={hero.id}
                  onClick={() => toggleSlot(hero.id)}
                  className={`text-left rounded-lg border-2 p-2 transition ${selected ? "scale-95" : "hover:scale-[1.03]"}`}
                  style={{
                    borderColor: selected ? RARITY_COLORS[hero.rarity] : "transparent",
                    background: `linear-gradient(to bottom, ${hero.color}20, #0f172a 60%)`,
                  }}
                >
                  <div className="flex items-start justify-between">
                    <div className="h-14 w-14 rounded-lg overflow-hidden border-2" style={{ borderColor: RARITY_COLORS[hero.rarity] }}>
                      <HeroPortrait heroId={hero.id} name={hero.name} color={hero.color} size={56} />
                    </div>
                    <div className="text-[9px] px-1.5 py-0.5 rounded-full" style={{ background: RARITY_COLORS[hero.rarity] + "30", color: RARITY_COLORS[hero.rarity] }}>
                      {hero.rarity[0].toUpperCase()}
                    </div>
                  </div>
                  <div className="font-semibold text-xs mt-1 truncate">{hero.name}</div>
                  <div className="text-[9px] text-slate-400">{ROLE_LABEL[hero.role]} · Lv {owned?.level || 1}</div>
                  <div className="flex items-center gap-1 mt-0.5">
                    <span className="text-[9px]" style={{ color: ELEMENT_COLOR[hero.element] }}>{ELEMENT_LABEL[hero.element]}</span>
                    <span className="text-[9px] text-slate-500">· {PANtheon_LABEL[hero.pantheon].split(" ")[0]}</span>
                  </div>
                  {selected && <div className="mt-1 text-[10px] text-amber-400 font-bold">✓ SELECTED</div>}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
