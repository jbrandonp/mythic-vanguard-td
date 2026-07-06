"use client";
import { useGameStore } from "@/lib/store";
import { useState } from "react";
import { HEROES, HERO_BY_ID, RARITY_COLORS, ROLE_LABEL } from "@/lib/heroes";
import { computeSquadSnapshot } from "@/lib/modes";
import { BackButton } from "@/components/game/BackButton";

export function PvPScreen() {
  const player = useGameStore((s) => s.player);
  const heroes = useGameStore((s) => s.heroes);
  const token = useGameStore((s) => s.token);
  const refreshPlayer = useGameStore((s) => s.refreshPlayer);
  const showToast = useGameStore((s) => s.showToast);

  const [slots, setSlots] = useState<string[]>([]);
  const [matching, setMatching] = useState(false);
  const [result, setResult] = useState<any>(null);

  if (!player) return null;

  const ownedHeroIds = new Set(heroes.map((h) => h.heroId));
  const ownedHeroes = HEROES.filter((h) => ownedHeroIds.has(h.id));

  const toggleSlot = (heroId: string) => {
    if (slots.includes(heroId)) setSlots(slots.filter((s) => s !== heroId));
    else if (slots.length < 5) setSlots([...slots, heroId]);
    else showToast("Squad full (5/5)", "info");
  };

  const squadSnapshot = computeSquadSnapshot(slots);

  const queueMatch = async () => {
    if (slots.length !== 5) {
      showToast("Select 5 heroes first.", "error");
      return;
    }
    setMatching(true);
    setResult(null);
    try {
      const res = await fetch("/api/pvp/queue", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ squadHeroIds: slots }),
      });
      const data = await res.json();
      if (data.error) {
        showToast(data.error, "error");
      } else {
        setResult(data);
        await refreshPlayer();
        showToast(data.playerWon ? "Victory!" : "Defeat...", data.playerWon ? "success" : "error");
      }
    } catch (e: any) {
      showToast(e.message, "error");
    } finally {
      setMatching(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
        <BackButton />
        <h1 className="text-2xl font-bold">Ranked Arena</h1>

        {/* Rating */}
        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="rounded-lg bg-slate-900/60 border border-slate-700/50 p-3 text-center">
            <div className="text-slate-400 text-[10px]">RATING</div>
            <div className="text-lg font-bold text-amber-400">{player.rankedRating}</div>
          </div>
          <div className="rounded-lg bg-slate-900/60 border border-slate-700/50 p-3 text-center">
            <div className="text-slate-400 text-[10px]">WINS</div>
            <div className="text-lg font-bold text-emerald-400">{player.pvpWins}</div>
          </div>
          <div className="rounded-lg bg-slate-900/60 border border-slate-700/50 p-3 text-center">
            <div className="text-slate-400 text-[10px]">LOSSES</div>
            <div className="text-lg font-bold text-red-400">{player.pvpLosses}</div>
          </div>
        </div>

        {/* Squad preview */}
        <div className="rounded-xl bg-slate-900/60 border border-slate-700/50 p-3">
          <div className="text-xs text-slate-400 mb-2">Your Squad ({slots.length}/5)</div>
          <div className="grid grid-cols-5 gap-2">
            {[0, 1, 2, 3, 4].map((i) => {
              const hero = slots[i] ? HERO_BY_ID[slots[i]] : null;
              return (
                <div key={i} className={`aspect-square rounded-lg border-2 flex items-center justify-center p-1 ${hero ? "" : "border-dashed border-slate-700"}`} style={hero ? { borderColor: RARITY_COLORS[hero.rarity], background: hero.color + "20" } : {}}>
                  {hero ? (
                    <div className="text-center">
                      <div className="text-xs font-bold" style={{ color: hero.color }}>{hero.name.slice(0, 2)}</div>
                      <div className="text-[9px] text-slate-400">{ROLE_LABEL[hero.role]}</div>
                    </div>
                  ) : (
                    <div className="text-slate-600 text-[10px]">Slot {i + 1}</div>
                  )}
                </div>
              );
            })}
          </div>
          {slots.length === 5 && (
            <div className="grid grid-cols-3 gap-2 mt-3 text-[10px] text-center">
              <div className="rounded bg-slate-800/60 p-1">Power: <span className="text-amber-400 font-bold">{squadSnapshot.totalPower}</span></div>
              <div className="rounded bg-slate-800/60 p-1">Burst: <span className="text-red-400 font-bold">{squadSnapshot.burstScore}</span></div>
              <div className="rounded bg-slate-800/60 p-1">Sustain: <span className="text-emerald-400 font-bold">{squadSnapshot.sustainScore}</span></div>
            </div>
          )}
        </div>

        {/* Owned heroes */}
        <div>
          <div className="text-xs text-slate-400 mb-2">Tap to add/remove from squad:</div>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
            {ownedHeroes.map((hero) => {
              const selected = slots.includes(hero.id);
              return (
                <button
                  key={hero.id}
                  onClick={() => toggleSlot(hero.id)}
                  className={`rounded-lg border-2 p-2 text-left ${selected ? "scale-95" : "hover:scale-[1.03]"} transition`}
                  style={{ borderColor: selected ? RARITY_COLORS[hero.rarity] : "transparent", background: `linear-gradient(to bottom, ${hero.color}20, #0f172a 70%)` }}
                >
                  <div className="text-xs font-bold truncate">{hero.name}</div>
                  <div className="text-[9px] text-slate-400">{ROLE_LABEL[hero.role]}</div>
                  {selected && <div className="text-[9px] text-amber-400 mt-0.5">✓ Selected</div>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Match button */}
        <button
          onClick={queueMatch}
          disabled={slots.length !== 5 || matching}
          className="w-full px-4 py-3 rounded-lg bg-gradient-to-r from-red-600 to-rose-700 text-white font-bold hover:from-red-500 hover:to-rose-600 disabled:opacity-50"
        >
          {matching ? "Matchmaking..." : "Find Match (5/5)"}
        </button>

        {/* Result */}
        {result && (
          <div className="rounded-2xl border-2 p-5 text-center" style={{ borderColor: result.playerWon ? "#34D399" : "#EF4444", background: result.playerWon ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)" }}>
            <div className="text-3xl mb-2">{result.playerWon ? "🏆" : "💀"}</div>
            <h3 className={`text-xl font-bold ${result.playerWon ? "text-emerald-400" : "text-red-400"}`}>
              {result.playerWon ? "Victory!" : "Defeat"}
            </h3>
            <div className="text-xs text-slate-400 mt-2">vs {result.opponentName}</div>
            <div className="text-xs text-slate-300 mt-1">Opponent squad: {result.opponentHeroes.join(", ")}</div>
            <div className="grid grid-cols-3 gap-2 mt-3 text-xs">
              <div className="rounded bg-slate-800/60 p-2">Your Power: <span className="text-amber-400 font-bold">{result.scoreA}</span></div>
              <div className="rounded bg-slate-800/60 p-2">Enemy Power: <span className="text-red-400 font-bold">{result.scoreB}</span></div>
              <div className="rounded bg-slate-800/60 p-2">Rating: <span className={result.ratingDelta >= 0 ? "text-emerald-400" : "text-red-400"}>{result.ratingDelta >= 0 ? "+" : ""}{result.ratingDelta}</span></div>
            </div>
            <div className="text-xs text-slate-400 mt-3">Rewards: +{result.rewards.gold} 🪙 · +{result.rewards.essence} ✦ · +{result.rewards.xp} XP</div>
          </div>
        )}
      </div>
    </div>
  );
}
