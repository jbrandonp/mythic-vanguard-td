"use client";
import { useGameStore } from "@/lib/store";
import { useEffect, useState } from "react";
import { BackButton } from "@/components/game/BackButton";

export function DailyChallengesScreen() {
  const token = useGameStore((s) => s.token);
  const refreshPlayer = useGameStore((s) => s.refreshPlayer);
  const showToast = useGameStore((s) => s.showToast);
  const [data, setData] = useState<any>(null);
  const [claiming, setClaiming] = useState<string | null>(null);

  const load = () => {
    if (!token) return;
    fetch("/api/daily/challenges", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then(setData);
  };
  useEffect(() => { load(); }, [token]);

  if (!data) return <div className="flex-1 flex items-center justify-center">Loading challenges...</div>;

  const claim = async (id: string) => {
    setClaiming(id);
    try {
      const res = await fetch("/api/daily/challenges", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ challenge_id: id }),
      });
      const result = await res.json();
      if (result.success) {
        showToast(`Challenge complete! Reward claimed.`, "success");
        await refreshPlayer();
        load();
      } else {
        showToast(result.error || "Claim failed", "error");
      }
    } finally {
      setClaiming(null);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        <BackButton />
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Daily Challenges</h1>
          <div className="text-xs text-amber-400">Resets in {data.resets_in_hours}h</div>
        </div>

        <div className="space-y-3">
          {data.challenges.map((c: any) => {
            const pct = Math.min(100, (c.progress / c.target) * 100);
            return (
              <div
                key={c.id}
                className={`rounded-xl border-2 p-4 ${c.claimed ? "border-slate-700 opacity-50" : c.completed ? "border-amber-500 bg-amber-500/10" : "border-slate-700 bg-slate-900/60"}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="font-bold text-sm">{c.desc}</div>
                    <div className="text-xs text-slate-400 mt-1">
                      Progress: {c.progress} / {c.target}
                    </div>
                    {/* Progress bar */}
                    <div className="h-2 rounded-full bg-slate-800 mt-2 overflow-hidden">
                      <div
                        className={`h-full transition-all ${c.completed ? "bg-amber-400" : "bg-purple-500"}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-right ml-3 flex-shrink-0">
                    <div className="text-xs text-slate-400 mb-1">Reward</div>
                    <div className="flex flex-col gap-0.5 text-xs">
                      {c.reward.gold && <span className="text-amber-400">{c.reward.gold}🪙</span>}
                      {c.reward.essence && <span className="text-emerald-400">{c.reward.essence}✦</span>}
                      {c.reward.runestones && <span className="text-purple-400">{c.reward.runestones}◈</span>}
                      {c.reward.gems && <span className="text-pink-400">{c.reward.gems}💎</span>}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => claim(c.id)}
                  disabled={c.claimed || !c.completed || claiming === c.id}
                  className={`w-full mt-3 px-3 py-1.5 rounded-lg text-xs font-bold ${
                    c.claimed ? "bg-slate-800 text-slate-500"
                    : c.completed ? "bg-amber-500 text-slate-950 hover:bg-amber-400"
                    : "bg-slate-800 text-slate-500"
                  }`}
                >
                  {c.claimed ? "✓ Claimed" : c.completed ? (claiming === c.id ? "Claiming..." : "Claim Reward") : "In Progress"}
                </button>
              </div>
            );
          })}
        </div>

        <div className="rounded-xl bg-slate-900/60 border border-slate-700/50 p-4 text-xs text-slate-400">
          <p className="font-semibold text-amber-300">Daily Habits</p>
          <p className="mt-1">New challenges rotate every 24 hours. Complete all 3 to maximize your daily rewards — they're a key part of the Hook cycle that keeps your heroes growing!</p>
        </div>
      </div>
    </div>
  );
}
