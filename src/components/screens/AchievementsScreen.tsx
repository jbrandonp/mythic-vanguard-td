"use client";
import { useGameStore } from "@/lib/store";
import { useEffect, useState } from "react";
import { BackButton } from "@/components/game/BackButton";

const CATEGORY_COLORS: Record<string, string> = {
  general: "#9CA3AF",
  combat: "#EF4444",
  collection: "#A855F7",
  progression: "#34D399",
  pvp: "#F59E0B",
  tower: "#60A5FA",
  runes: "#7C3AED",
};

export function AchievementsScreen() {
  const token = useGameStore((s) => s.token);
  const refreshPlayer = useGameStore((s) => s.refreshPlayer);
  const showToast = useGameStore((s) => s.showToast);
  const [data, setData] = useState<any>(null);
  const [claiming, setClaiming] = useState<string | null>(null);

  const load = () => {
    if (!token) return;
    fetch("/api/achievements", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then(setData);
  };
  useEffect(() => { load(); }, [token]);

  if (!data) return <div className="flex-1 flex items-center justify-center">Loading achievements...</div>;

  const claim = async (id: string) => {
    setClaiming(id);
    try {
      const res = await fetch("/api/achievements", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ achievement_id: id }),
      });
      const result = await res.json();
      if (result.success) {
        showToast(`Achievement claimed!`, "success");
        await refreshPlayer();
        load();
      } else {
        showToast(result.error || "Claim failed", "error");
      }
    } finally {
      setClaiming(null);
    }
  };

  const grouped: Record<string, any[]> = {};
  for (const a of data.achievements) {
    if (!grouped[a.category]) grouped[a.category] = [];
    grouped[a.category].push(a);
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
        <BackButton />
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Achievements</h1>
          <div className="text-xs text-slate-400">
            {data.stats.unlocked}/{data.stats.total} unlocked · {data.stats.claimed} claimed
          </div>
        </div>

        {/* Progress overview */}
        <div className="rounded-xl bg-gradient-to-br from-amber-900/40 to-purple-900/40 border border-amber-500/40 p-4">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-amber-300 font-bold">Achievement Progress</span>
            <span>{Math.round((data.stats.unlocked / data.stats.total) * 100)}%</span>
          </div>
          <div className="h-3 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-purple-600 transition-all"
              style={{ width: `${(data.stats.unlocked / data.stats.total) * 100}%` }}
            />
          </div>
        </div>

        {/* Grouped achievements */}
        {Object.entries(grouped).map(([cat, items]) => (
          <div key={cat}>
            <h2 className="text-sm font-semibold mb-2" style={{ color: CATEGORY_COLORS[cat] }}>
              {cat.charAt(0).toUpperCase() + cat.slice(1)} ({items.filter((i) => i.unlocked).length}/{items.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {items.map((a) => (
                <div
                  key={a.id}
                  className={`rounded-lg border-2 p-3 ${a.claimed ? "border-slate-700 opacity-50" : a.unlocked ? "border-amber-500 bg-amber-500/10" : a.can_claim ? "border-amber-500 bg-amber-500/20 animate-pulse" : "border-slate-700 bg-slate-900/60"}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="font-bold text-sm flex items-center gap-2">
                        {a.unlocked && <span className="text-amber-400">★</span>}
                        {a.name}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{a.desc}</div>
                      <div className="flex gap-2 mt-2 text-[10px]">
                        {a.reward.gold && <span className="text-amber-400">{a.reward.gold}🪙</span>}
                        {a.reward.essence && <span className="text-emerald-400">{a.reward.essence}✦</span>}
                        {a.reward.runestones && <span className="text-purple-400">{a.reward.runestones}◈</span>}
                        {a.reward.gems && <span className="text-pink-400">{a.reward.gems}💎</span>}
                      </div>
                    </div>
                  </div>
                  {a.can_claim && (
                    <button
                      onClick={() => claim(a.id)}
                      disabled={claiming === a.id}
                      className="w-full mt-2 px-2 py-1 rounded-md bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400"
                    >
                      {claiming === a.id ? "Claiming..." : "Claim Reward"}
                    </button>
                  )}
                  {a.claimed && (
                    <div className="text-center text-[10px] text-emerald-400 mt-2">✓ Claimed</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
