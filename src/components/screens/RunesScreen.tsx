"use client";
import { useGameStore } from "@/lib/store";
import { useEffect, useState } from "react";
import { RUNE_POOL, RUNE_CATEGORY_LABEL, RUNE_CATEGORY_COLOR } from "@/lib/runes";
import { BackButton } from "@/components/game/BackButton";

const RARITY_COLOR: Record<string, string> = {
  common: "#9CA3AF",
  rare: "#3B82F6",
  epic: "#A855F7",
  legendary: "#F59E0B",
};

export function RunesScreen() {
  const token = useGameStore((s) => s.token);
  const player = useGameStore((s) => s.player);
  const refreshPlayer = useGameStore((s) => s.refreshPlayer);
  const showToast = useGameStore((s) => s.showToast);
  const [runes, setRunes] = useState<any[]>([]);
  const [crafting, setCrafting] = useState(false);
  const [filter, setFilter] = useState<"all" | "control" | "burst" | "sustain">("all");

  useEffect(() => {
    if (!token) return;
    fetch("/api/rune/list", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => setRunes(d.runes || []));
  }, [token]);

  const craft = async () => {
    if (!token) return;
    setCrafting(true);
    try {
      const res = await fetch("/api/rune/craft", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (data.rune) {
        showToast(`${data.rune.rarity} rune: ${data.rune.name}!`, "success");
        setRunes([data.rune, ...runes]);
        await refreshPlayer();
      } else {
        showToast(data.error || "Crafting failed", "error");
      }
    } finally {
      setCrafting(false);
    }
  };

  const filtered = runes.filter((r) => filter === "all" || r.category === filter);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
        <BackButton />
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Rune Workshop</h1>
          <div className="text-xs text-purple-400 font-bold">{player?.runestones || 0} ◈</div>
        </div>

        {/* Craft */}
        <div className="rounded-2xl bg-gradient-to-br from-purple-900/40 to-slate-900 border border-purple-700/40 p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold">Craft Random Rune</h3>
              <p className="text-xs text-slate-400 mt-1">Cost: 50 ◈ runestones · Rarity rates: 60% Common · 28% Rare · 10% Epic · 2% Legendary</p>
            </div>
            <button
              onClick={craft}
              disabled={crafting || (player?.runestones || 0) < 50}
              className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm disabled:opacity-50"
            >
              {crafting ? "Crafting..." : "Craft (50 ◈)"}
            </button>
          </div>
        </div>

        {/* Filter */}
        <div className="flex gap-1 text-xs">
          {(["all", "control", "burst", "sustain"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1 rounded-md ${filter === f ? "bg-amber-500 text-slate-950 font-semibold" : "bg-slate-800/60 text-slate-300"}`}
            >
              {f === "all" ? "All" : RUNE_CATEGORY_LABEL[f]}
            </button>
          ))}
        </div>

        {/* Runes list */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {filtered.map((r) => (
            <div
              key={r.id}
              className="rounded-lg border-2 p-3"
              style={{ borderColor: RARITY_COLOR[r.rarity], background: `linear-gradient(to bottom, ${RUNE_CATEGORY_COLOR[r.category as keyof typeof RUNE_CATEGORY_COLOR]}15, #0f172a 60%)` }}
            >
              <div className="flex items-center justify-between">
                <div className="text-sm font-bold">{r.name}</div>
                <div className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: RUNE_CATEGORY_COLOR[r.category as keyof typeof RUNE_CATEGORY_COLOR] + "30", color: RUNE_CATEGORY_COLOR[r.category as keyof typeof RUNE_CATEGORY_COLOR] }}>
                  {RUNE_CATEGORY_LABEL[r.category as keyof typeof RUNE_CATEGORY_LABEL]}
                </div>
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">{r.rarity}</div>
              <div className="text-xs text-slate-300 mt-2">{r.description}</div>
              <div className="flex flex-wrap gap-1 mt-2 text-[9px]">
                {r.damagePct !== 0 && <span className="text-red-400">DMG {r.damagePct > 0 ? "+" : ""}{r.damagePct}%</span>}
                {r.hpPct !== 0 && <span className="text-emerald-400">HP {r.hpPct > 0 ? "+" : ""}{r.hpPct}%</span>}
                {r.attackSpeedPct !== 0 && <span className="text-amber-400">SPD +{r.attackSpeedPct}%</span>}
                {r.rangePct !== 0 && <span className="text-blue-400">RNG +{r.rangePct}%</span>}
                {r.cooldownPct !== 0 && <span className="text-purple-400">CD -{r.cooldownPct}%</span>}
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-full text-center text-slate-500 py-8 text-sm">
              No runes {filter !== "all" && `in ${RUNE_CATEGORY_LABEL[filter as keyof typeof RUNE_CATEGORY_LABEL]} category`}. Craft some above!
            </div>
          )}
        </div>

        {/* Rune catalog preview */}
        <div className="mt-6">
          <h3 className="text-sm font-semibold text-slate-300 mb-2">Rune Catalog ({RUNE_POOL.length} types)</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {RUNE_POOL.map((r) => (
              <div key={r.id} className="rounded-lg border border-slate-700/50 p-2 bg-slate-900/40 text-xs">
                <div className="font-semibold">{r.name}</div>
                <div className="text-[10px] text-slate-500">{r.rarity}</div>
                <div className="text-[10px] text-slate-400 mt-1">{r.description}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
