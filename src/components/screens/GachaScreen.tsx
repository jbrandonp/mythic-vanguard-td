"use client";
import { useGameStore } from "@/lib/store";
import { useState } from "react";
import { HEROES, RARITY_COLORS } from "@/lib/heroes";
import { BackButton } from "@/components/game/BackButton";
import { HeroPortrait } from "@/components/game/HeroPortrait";
import { sfx } from "@/lib/audio";

export function GachaScreen() {
  const player = useGameStore((s) => s.player);
  const token = useGameStore((s) => s.token);
  const refreshPlayer = useGameStore((s) => s.refreshPlayer);
  const showToast = useGameStore((s) => s.showToast);

  const [pulling, setPulling] = useState(false);
  const [pullResults, setPullResults] = useState<any[] | null>(null);
  const [showResults, setShowResults] = useState(false);

  if (!player) return null;
  const SINGLE_COST = 100;
  const TEN_COST = 900;

  const doPull = async (count: 1 | 10) => {
    if (player.gems < (count === 10 ? TEN_COST : SINGLE_COST)) {
      showToast("Not enough gems. Visit the shop to purchase more.", "error");
      return;
    }
    setPulling(true);
    try {
      const res = await fetch("/api/gacha/pull", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ count }),
      });
      const data = await res.json();
      if (data.error) {
        showToast(data.error, "error");
        return;
      }
      setPullResults(data.pulls);
      setShowResults(true);
      // Play SFX based on best rarity pulled
      const hasLegendary = data.pulls.some((p: any) => p.rarity === "legendary");
      if (hasLegendary) sfx.legendary();
      else sfx.pull();
      await refreshPlayer();
    } catch (e: any) {
      showToast(e.message, "error");
    } finally {
      setPulling(false);
    }
  };

  // Banner featured: Zeus + Wukong
  const featured = ["zeus", "wukong", "medusa", "voidcaller"];

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
        <BackButton />
        <h1 className="text-2xl font-bold">Summon</h1>

        {/* Pity counter */}
        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="rounded-lg bg-slate-900/60 border border-slate-700/50 p-3 text-center">
            <div className="text-slate-400 text-[10px]">LEGENDARY PITY</div>
            <div className="text-lg font-bold text-amber-400">{player.pityCounterLegendary}/75</div>
            <div className="text-[9px] text-slate-500">Soft pity at 60</div>
          </div>
          <div className="rounded-lg bg-slate-900/60 border border-slate-700/50 p-3 text-center">
            <div className="text-slate-400 text-[10px]">TOTAL PULLS</div>
            <div className="text-lg font-bold text-purple-400">{player.totalPulls}</div>
          </div>
          <div className="rounded-lg bg-slate-900/60 border border-slate-700/50 p-3 text-center">
            <div className="text-slate-400 text-[10px]">GEMS</div>
            <div className="text-lg font-bold text-pink-400">{player.gems}</div>
            <div className="text-[9px] text-slate-500">100 = 1 pull · 900 = 10</div>
          </div>
        </div>

        {/* Banner */}
        <div className="relative rounded-2xl overflow-hidden border-2 border-amber-500/50 p-6 sm:p-8 bg-gradient-to-br from-purple-900/80 via-slate-900 to-amber-900/40">
          <div className="text-center">
            <div className="text-[10px] text-amber-400 uppercase tracking-widest">Standard Banner</div>
            <h2 className="text-3xl font-black mt-1 bg-gradient-to-r from-amber-300 to-purple-300 bg-clip-text text-transparent">Aether Convergence</h2>
            <p className="text-xs text-slate-300 mt-2">All 30 heroes available · 2.5% Legendary rate · Soft pity at pull 60 · Hard pity at pull 75</p>
          </div>

          <div className="grid grid-cols-4 gap-2 mt-5">
            {featured.map((id) => {
              const h = HEROES.find((x) => x.id === id);
              if (!h) return null;
              return (
                <div key={id} className="rounded-lg border-2 p-2 text-center" style={{ borderColor: RARITY_COLORS[h.rarity], background: `linear-gradient(to bottom, ${h.color}30, #0f172a 60%)` }}>
                  <div className="h-16 w-16 mx-auto rounded-lg overflow-hidden border-2" style={{ borderColor: RARITY_COLORS[h.rarity] }}>
                    <HeroPortrait heroId={h.id} name={h.name} color={h.color} size={64} />
                  </div>
                  <div className="text-[10px] font-semibold mt-1 truncate">{h.name}</div>
                  <div className="text-[9px] text-amber-400">RATE UP</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pull buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => doPull(1)}
            disabled={pulling}
            className="rounded-xl bg-gradient-to-r from-slate-700 to-slate-800 hover:from-slate-600 hover:to-slate-700 p-4 disabled:opacity-50"
          >
            <div className="font-bold text-sm">Summon ×1</div>
            <div className="text-xs text-pink-400 mt-1">100 💎 gems</div>
          </button>
          <button
            onClick={() => doPull(10)}
            disabled={pulling}
            className="rounded-xl bg-gradient-to-r from-amber-600 to-purple-700 hover:from-amber-500 hover:to-purple-600 p-4 disabled:opacity-50"
          >
            <div className="font-bold text-sm">Summon ×10 {pulling && "..."}</div>
            <div className="text-xs text-amber-200 mt-1">900 💎 gems (10% off!)</div>
          </button>
        </div>

        <div className="text-center text-[10px] text-slate-500">
          <p>Server-authoritative gacha. Every pull is logged. Pity counter is preserved across sessions.</p>
          <p className="mt-1">Dupe heroes convert to essence shards: Common 5 · Rare 15 · Epic 50 · Legendary 200</p>
        </div>

        {/* Pull results modal */}
        {showResults && pullResults && (
          <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4" onClick={() => setShowResults(false)}>
            <div className="bg-slate-900 border-2 border-amber-500/60 rounded-2xl p-6 max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-xl font-bold text-center mb-4 bg-gradient-to-r from-amber-300 to-purple-300 bg-clip-text text-transparent">Summoning Results</h3>
              <div className="grid grid-cols-5 gap-2 mb-4">
                {pullResults.map((p, i) => {
                  const hero = HEROES.find((h) => h.id === p.heroId);
                  if (!hero) return null;
                  return (
                    <div
                      key={i}
                      className="rounded-lg border-2 p-2 text-center animate-in fade-in zoom-in duration-300"
                      style={{ borderColor: RARITY_COLORS[p.rarity as keyof typeof RARITY_COLORS], background: `linear-gradient(to bottom, ${hero.color}30, #0f172a 60%)` }}
                    >
                      <div className="h-14 w-14 mx-auto rounded-lg overflow-hidden border-2" style={{ borderColor: RARITY_COLORS[p.rarity as keyof typeof RARITY_COLORS] }}>
                        <HeroPortrait heroId={hero.id} name={hero.name} color={hero.color} size={56} />
                      </div>
                      <div className="text-[9px] font-semibold mt-1 truncate">{hero.name}</div>
                      <div className="text-[9px]" style={{ color: RARITY_COLORS[p.rarity as keyof typeof RARITY_COLORS] }}>{p.rarity}</div>
                      {p.isDupe && <div className="text-[9px] text-emerald-400">+{p.dupeShardReward}✦</div>}
                    </div>
                  );
                })}
              </div>
              <button onClick={() => setShowResults(false)} className="w-full px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-bold hover:bg-amber-400">
                Continue
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
