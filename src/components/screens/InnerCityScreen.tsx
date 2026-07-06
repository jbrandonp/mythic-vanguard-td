"use client";
import { useGameStore } from "@/lib/store";
import { useEffect, useState } from "react";
import { BackButton } from "@/components/game/BackButton";

export function InnerCityScreen() {
  const token = useGameStore((s) => s.token);
  const refreshPlayer = useGameStore((s) => s.refreshPlayer);
  const showToast = useGameStore((s) => s.showToast);
  const [state, setState] = useState<any>(null);

  const load = () => {
    if (!token) return;
    fetch("/api/innercity/state", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then(setState);
  };

  useEffect(() => { load(); }, [token]);

  if (!state) return <div className="flex-1 flex items-center justify-center">Loading city...</div>;

  const collect = async () => {
    const res = await fetch("/api/innercity/state", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action: "collect" }),
    });
    const data = await res.json();
    if (data.success) {
      showToast(`Collected: ${data.collected.gold} 🪙, ${data.collected.essence} ✦, ${data.collected.runestones} ◈`, "success");
      await refreshPlayer();
      load();
    }
  };

  const upgrade = async (building: string) => {
    const res = await fetch("/api/innercity/state", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action: "upgrade", building }),
    });
    const data = await res.json();
    if (data.success) {
      showToast(`${building} upgraded to Lvl ${data.newLevel}!`, "success");
      await refreshPlayer();
      load();
    } else {
      showToast(data.error || "Upgrade failed", "error");
    }
  };

  const buildings: { key: string; label: string; icon: string; description: string }[] = [
    { key: "goldMine", label: "Gold Mine", icon: "⛏", description: "Produces gold passively over time" },
    { key: "essenceWell", label: "Essence Well", icon: "💧", description: "Produces essence shards for hero leveling" },
    { key: "runestoneQuarry", label: "Runestone Quarry", icon: "◈", description: "Produces runestones for rune crafting" },
    { key: "barracks", label: "Barracks", icon: "🏰", description: "Produces player XP for leveling up" },
    { key: "workshop", label: "Workshop", icon: "🔧", description: "Tech tree unlocks (future)" },
  ];

  const totalPending = buildings.reduce((sum, b) => sum + (state.pending[b.key]?.pending || 0), 0);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
        <BackButton />
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Inner City</h1>
          <button
            onClick={collect}
            disabled={totalPending === 0}
            className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-bold text-sm hover:bg-amber-400 disabled:opacity-50"
          >
            Collect All ({totalPending})
          </button>
        </div>
        <p className="text-xs text-slate-400">Passive resource generation. Production caps at 24h. Upgrade buildings to increase output and unlock higher tiers.</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {buildings.map((b) => {
            const lvl = state.levels[b.key];
            const rate = state.productionRates[b.key];
            const pending = state.pending[b.key]?.pending || 0;
            const cost = state.upgradeCosts[b.key];
            return (
              <div key={b.key} className="rounded-xl bg-slate-900/60 border border-slate-700/50 p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-lg bg-slate-800 flex items-center justify-center text-2xl">{b.icon}</div>
                    <div>
                      <div className="font-bold text-sm">{b.label}</div>
                      <div className="text-[10px] text-slate-400">Level {lvl}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-amber-400 font-bold">{rate.perHour}/hr</div>
                    <div className="text-[10px] text-slate-500">{rate.currency}</div>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 mb-2">{b.description}</p>
                <div className="flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-400">Pending:</span>{" "}
                    <span className="text-amber-300 font-bold">{pending}</span>
                  </div>
                  {lvl < 20 && (
                    <button
                      onClick={() => upgrade(b.key)}
                      className="px-3 py-1 rounded-md bg-emerald-800 hover:bg-emerald-700 text-[11px] font-semibold"
                    >
                      ⬆ Lvl {lvl + 1} ({cost.gold}🪙 {cost.essence}✦)
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
