"use client";
import { useGameStore } from "@/lib/store";
import { useState } from "react";
import { HEROES, HERO_BY_ID, RARITY_COLORS, PANtheon_LABEL, ROLE_LABEL, ELEMENT_LABEL, ELEMENT_COLOR, Rarity, Pantheon, Role } from "@/lib/heroes";
import { BackButton } from "@/components/game/BackButton";
import { HeroPortrait } from "@/components/game/HeroPortrait";

export function HeroRosterScreen() {
  const heroes = useGameStore((s) => s.heroes);
  const setScreen = useGameStore((s) => s.setScreen);
  const [filter, setFilter] = useState<{ pantheon: Pantheon | "all"; role: Role | "all"; rarity: Rarity | "all" }>({ pantheon: "all", role: "all", rarity: "all" });

  const ownedHeroIds = new Set(heroes.map((h) => h.heroId));
  const filtered = HEROES.filter((h) => {
    if (filter.pantheon !== "all" && h.pantheon !== filter.pantheon) return false;
    if (filter.role !== "all" && h.role !== filter.role) return false;
    if (filter.rarity !== "all" && h.rarity !== filter.rarity) return false;
    return true;
  });
  const owned = filtered.filter((h) => ownedHeroIds.has(h.id));
  const notOwned = filtered.filter((h) => !ownedHeroIds.has(h.id));

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-6xl mx-auto px-4 py-6 space-y-4">
        <BackButton />
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h1 className="text-2xl font-bold">Hero Roster</h1>
          <div className="text-xs text-slate-400">{owned.length} owned / {HEROES.length} total</div>
        </div>

        {/* Filters */}
        <div className="space-y-2 text-xs">
          <FilterRow
            label="Pantheon"
            value={filter.pantheon}
            options={[["all", "All"], ["eastern", "Eastern"], ["greco_roman", "Greco-Roman"], ["neutral", "Neutral"]]}
            onChange={(v) => setFilter({ ...filter, pantheon: v as any })}
          />
          <FilterRow
            label="Role"
            value={filter.role}
            options={[["all", "All"], ["tank", "Tank"], ["magic_dps", "DPS"], ["healer", "Healer"], ["buffer", "Support"]]}
            onChange={(v) => setFilter({ ...filter, role: v as any })}
          />
          <FilterRow
            label="Rarity"
            value={filter.rarity}
            options={[["all", "All"], ["common", "Common"], ["rare", "Rare"], ["epic", "Epic"], ["legendary", "Legendary"]]}
            onChange={(v) => setFilter({ ...filter, rarity: v as any })}
          />
        </div>

        {/* Owned heroes */}
        {owned.length > 0 && (
          <div>
            <h2 className="text-sm font-semibold text-slate-300 mb-2">Owned ({owned.length})</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
              {owned.map((hero) => {
                const ownedInst = heroes.find((h) => h.heroId === hero.id);
                return (
                  <button
                    key={hero.id}
                    onClick={() => {
                      useGameStore.setState({ selectedHeroInstanceId: ownedInst?.id });
                      setScreen("hero_detail");
                    }}
                    className="text-left rounded-lg border-2 p-2 hover:scale-[1.03] transition group"
                    style={{ borderColor: RARITY_COLORS[hero.rarity], background: `linear-gradient(to bottom, ${hero.color}20, #0f172a 70%)` }}
                  >
                    <div className="flex items-start justify-between">
                      <div className="h-16 w-16 rounded-lg overflow-hidden border-2 flex items-center justify-center" style={{ borderColor: RARITY_COLORS[hero.rarity], background: hero.color + "20" }}>
                        <HeroPortrait heroId={hero.id} name={hero.name} color={hero.color} size={64} />
                      </div>
                      <div className="text-[9px] px-1.5 py-0.5 rounded-full" style={{ background: RARITY_COLORS[hero.rarity] + "30", color: RARITY_COLORS[hero.rarity] }}>
                        {hero.rarity[0].toUpperCase()}
                      </div>
                    </div>
                    <div className="font-semibold text-xs mt-1 truncate">{hero.name}</div>
                    <div className="text-[9px] text-slate-400">{ROLE_LABEL[hero.role]} · Lv {ownedInst?.level || 1}</div>
                    <div className="text-[9px]" style={{ color: ELEMENT_COLOR[hero.element] }}>{ELEMENT_LABEL[hero.element]}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Not owned */}
        {notOwned.length > 0 && (
          <div>
            <h2 className="text-sm font-semibold text-slate-300 mb-2 mt-4">Not Owned ({notOwned.length})</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
              {notOwned.map((hero) => (
                <button
                  key={hero.id}
                  onClick={() => setScreen("gacha")}
                  className="text-left rounded-lg border-2 border-slate-800 p-2 opacity-70 hover:opacity-100 transition group relative overflow-hidden"
                  style={{ background: `linear-gradient(to bottom, ${hero.color}10, #0f172a 70%)` }}
                >
                  <div className="flex items-start justify-between">
                    <div className="h-16 w-16 rounded-lg overflow-hidden border-2 border-slate-700 flex items-center justify-center relative">
                      <div className="absolute inset-0 backdrop-blur-sm bg-slate-900/40" />
                      <HeroPortrait heroId={hero.id} name={hero.name} color={hero.color} size={64} />
                      <div className="absolute inset-0 flex items-center justify-center text-2xl text-slate-300">🔒</div>
                    </div>
                    <div className="text-[9px] px-1.5 py-0.5 rounded-full" style={{ background: RARITY_COLORS[hero.rarity] + "20", color: RARITY_COLORS[hero.rarity] }}>
                      {hero.rarity[0].toUpperCase()}
                    </div>
                  </div>
                  <div className="font-semibold text-xs mt-1 truncate">{hero.name}</div>
                  <div className="text-[9px] text-slate-500">{ROLE_LABEL[hero.role]}</div>
                  <div className="text-[10px] text-amber-400 mt-1">→ Summon</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function FilterRow({ label, value, options, onChange }: any) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-20 text-slate-400">{label}</span>
      <div className="flex gap-1 flex-wrap">
        {options.map(([v, l]: any) => (
          <button
            key={v}
            onClick={() => onChange(v)}
            className={`px-2 py-1 rounded-md ${value === v ? "bg-amber-500 text-slate-950 font-semibold" : "bg-slate-800/60 text-slate-300"}`}
          >
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}
