"use client";
import { useGameStore } from "@/lib/store";
import { useState } from "react";
import { HEROES, RARITY_COLORS, PANtheon_LABEL, ROLE_LABEL, ELEMENT_LABEL, ELEMENT_COLOR, ELEMENT_ICON, Rarity, Pantheon, Role } from "@/lib/heroes";
import { BackButton } from "@/components/game/BackButton";
import { HeroPortrait } from "@/components/game/HeroPortrait";

const ROLE_ICONS: Record<string, string> = { tank: "🛡", magic_dps: "⚔", healer: "✚", buffer: "✦" };
const ROLE_COLORS: Record<string, string> = { tank: "#3B82F6", magic_dps: "#EF4444", healer: "#34D399", buffer: "#FBBF24" };
const RARITY_ORDER: Rarity[] = ["legendary", "epic", "rare", "common"];

export function HeroRosterScreen() {
  const heroes = useGameStore((s) => s.heroes);
  const setScreen = useGameStore((s) => s.setScreen);
  const [filter, setFilter] = useState<{ pantheon: Pantheon | "all"; role: Role | "all"; rarity: Rarity | "all" }>({ pantheon: "all", role: "all", rarity: "all" });

  const ownedHeroIds = new Set(heroes.map((h) => h.heroId));

  const ownedHeroes = HEROES.filter((h) => ownedHeroIds.has(h.id) &&
    (filter.pantheon === "all" || h.pantheon === filter.pantheon) &&
    (filter.role === "all" || h.role === filter.role) &&
    (filter.rarity === "all" || h.rarity === filter.rarity)
  );
  const notOwned = HEROES.filter((h) => !ownedHeroIds.has(h.id) &&
    (filter.pantheon === "all" || h.pantheon === filter.pantheon) &&
    (filter.role === "all" || h.role === filter.role) &&
    (filter.rarity === "all" || h.rarity === filter.rarity)
  );

  return (
    <div className="flex-1 overflow-y-auto relative">
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950 to-slate-900" />
      <div className="relative z-10 max-w-5xl mx-auto px-4 py-6 space-y-4">
        <BackButton />

        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h1 className="text-2xl font-black">Hero Collection</h1>
            <p className="text-xs text-slate-400 mt-0.5">{ownedHeroIds.size} / {HEROES.length} heroes collected</p>
          </div>
          <button
            onClick={() => setScreen("gacha")}
            className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white text-xs font-bold hover:from-purple-500 hover:to-fuchsia-500 transition"
          >
            ✨ Summon More
          </button>
        </div>

        {/* Collection progress bar */}
        <div className="rounded-xl bg-slate-900/60 border border-slate-700/50 p-3">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-400">Collection Progress</span>
            <span className="text-amber-400 font-bold">{Math.round((ownedHeroIds.size / HEROES.length) * 100)}%</span>
          </div>
          <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-amber-500 via-purple-500 to-pink-500 transition-all" style={{ width: `${(ownedHeroIds.size / HEROES.length) * 100}%` }} />
          </div>
          {/* Rarity breakdown */}
          <div className="flex gap-3 mt-2 text-[10px]">
            {RARITY_ORDER.map((r) => {
              const total = HEROES.filter((h) => h.rarity === r).length;
              const owned = HEROES.filter((h) => h.rarity === r && ownedHeroIds.has(h.id)).length;
              return (
                <div key={r} className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full" style={{ background: RARITY_COLORS[r] }} />
                  <span style={{ color: RARITY_COLORS[r] }}>{r[0].toUpperCase() + r.slice(1)}</span>
                  <span className="text-slate-500">{owned}/{total}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Filters */}
        <div className="space-y-2">
          <FilterRow
            label="Pantheon"
            value={filter.pantheon}
            options={[["all", "All"], ["eastern", "Eastern"], ["greco_roman", "Greco-Roman"], ["neutral", "Neutral"], ["norse", "Norse"], ["egyptian", "Egyptian"]]}
            onChange={(v) => setFilter({ ...filter, pantheon: v as any })}
          />
          <FilterRow
            label="Role"
            value={filter.role}
            options={[["all", "All"], ["tank", "🛡 Tank"], ["magic_dps", "⚔ DPS"], ["healer", "✚ Healer"], ["buffer", "✦ Support"]]}
            onChange={(v) => setFilter({ ...filter, role: v as any })}
          />
          <FilterRow
            label="Rarity"
            value={filter.rarity}
            options={[["all", "All"], ["legendary", "Legendary"], ["epic", "Epic"], ["rare", "Rare"], ["common", "Common"]]}
            onChange={(v) => setFilter({ ...filter, rarity: v as any })}
          />
        </div>

        {/* Owned heroes */}
        {ownedHeroes.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-slate-300 mb-2">Collected ({ownedHeroes.length})</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
              {ownedHeroes.map((hero) => {
                const ownedInst = heroes.find((h) => h.heroId === hero.id);
                return (
                  <button
                    key={hero.id}
                    onClick={() => {
                      useGameStore.setState({ selectedHeroInstanceId: ownedInst?.id });
                      setScreen("hero_detail");
                    }}
                    className="text-left rounded-xl border-2 p-2 hover:scale-[1.04] transition group relative overflow-hidden"
                    style={{ borderColor: RARITY_COLORS[hero.rarity], background: `linear-gradient(to bottom, ${hero.color}20, #0f172a 80%)` }}
                  >
                    <div className="aspect-square rounded-lg overflow-hidden border-2 mb-1.5 relative" style={{ borderColor: RARITY_COLORS[hero.rarity] }}>
                      <HeroPortrait heroId={hero.id} name={hero.name} color={hero.color} size={96} />
                      {/* Rarity badge */}
                      <div className="absolute top-1 right-1 px-1.5 py-0.5 rounded-full text-[8px] font-bold" style={{ background: RARITY_COLORS[hero.rarity] + "DD", color: "#fff" }}>
                        {hero.rarity[0].toUpperCase()}
                      </div>
                      {/* Element icon */}
                      <div className="absolute bottom-1 right-1 h-5 w-5 rounded-full bg-black/70 flex items-center justify-center text-[10px]" style={{ color: ELEMENT_COLOR[hero.element] }}>
                        {ELEMENT_ICON[hero.element]}
                      </div>
                      {/* Level */}
                      <div className="absolute bottom-1 left-1 px-1 py-0.5 rounded bg-black/70 text-[9px] font-bold text-amber-400">
                        Lv {ownedInst?.level || 1}
                      </div>
                    </div>
                    <div className="font-bold text-xs truncate">{hero.name}</div>
                    <div className="flex items-center gap-1 text-[9px]" style={{ color: ROLE_COLORS[hero.role] }}>
                      <span>{ROLE_ICONS[hero.role]}</span>
                      <span className="truncate">{ROLE_LABEL[hero.role]}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Not owned */}
        {notOwned.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-slate-400 mb-2 mt-4">Not Collected ({notOwned.length})</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
              {notOwned.map((hero) => (
                <button
                  key={hero.id}
                  onClick={() => setScreen("gacha")}
                  className="text-left rounded-xl border-2 border-slate-800 p-2 opacity-60 hover:opacity-100 transition group relative"
                  style={{ background: `linear-gradient(to bottom, ${hero.color}10, #0f172a 80%)` }}
                >
                  <div className="aspect-square rounded-lg overflow-hidden border-2 border-slate-700 mb-1.5 relative">
                    <div className="absolute inset-0 backdrop-blur-md bg-slate-900/60 z-10" />
                    <HeroPortrait heroId={hero.id} name={hero.name} color={hero.color} size={96} />
                    <div className="absolute inset-0 flex items-center justify-center z-20">
                      <div className="text-3xl">🔒</div>
                    </div>
                  </div>
                  <div className="font-bold text-xs truncate">{hero.name}</div>
                  <div className="text-[9px] text-amber-400 mt-0.5">→ Summon</div>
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
      <span className="w-16 text-[10px] text-slate-500 uppercase tracking-wide flex-shrink-0">{label}</span>
      <div className="flex gap-1 flex-wrap">
        {options.map(([v, l]: any) => (
          <button
            key={v}
            onClick={() => onChange(v)}
            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
              value === v ? "bg-amber-500 text-slate-950" : "bg-slate-800/60 text-slate-300 hover:bg-slate-700"
            }`}
          >
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}
