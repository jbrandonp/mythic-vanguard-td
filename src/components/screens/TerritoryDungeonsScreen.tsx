"use client";
import { useGameStore } from "@/lib/store";
import { useState, useEffect } from "react";
import { BackButton } from "@/components/game/BackButton";

export function TerritoryDungeonsScreen() {
  const player = useGameStore((s) => s.player);
  const setScreen = useGameStore((s) => s.setScreen);
  const showToast = useGameStore((s) => s.showToast);

  if (!player) return null;

  const isUnlocked = player.level >= 30 || player.campaignStage >= 30;
  const territories = [
    { id: 1, name: "Crystal Mines", desc: "Farm gold and essence shards", difficulty: 3, reward: { gold: 800, essence: 200 }, icon: "⛏" },
    { id: 2, name: "Frozen Caverns", desc: "Earn runestones for rune crafting", difficulty: 4, reward: { gold: 500, runestones: 50 }, icon: "❄" },
    { id: 3, name: "Ember Forge", desc: "High gold yield, fire-resistant enemies", difficulty: 4, reward: { gold: 1500, essence: 100 }, icon: "🔥" },
    { id: 4, name: "Aether Rift", desc: "All resources, but very dangerous", difficulty: 5, reward: { gold: 1000, essence: 300, runestones: 30 }, icon: "✦" },
  ];

  if (!isUnlocked) {
    return (
      <div className="flex-1 flex items-center justify-center px-6 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950 to-slate-900" />
        <div className="relative z-10 text-center max-w-sm">
          <div className="text-6xl mb-4">🔒</div>
          <h2 className="text-xl font-bold mb-2">Territory Dungeons</h2>
          <p className="text-sm text-slate-400">Unlocks at Player Level 30 or Campaign Stage 30.</p>
          <p className="text-xs text-slate-500 mt-2">Current: Level {player.level} · Stage {player.campaignStage}</p>
          <BackButton />
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto relative">
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950 to-slate-900" />
      <div className="relative z-10 max-w-3xl mx-auto px-4 py-6 space-y-4">
        <BackButton />
        <div>
          <h1 className="text-2xl font-black">Territory Dungeons</h1>
          <p className="text-xs text-slate-400 mt-1">Async PvE farming — earn resources at your own pace. No life pressure, no PvP.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {territories.map((t) => (
            <div key={t.id} className="rounded-2xl bg-slate-900/80 border border-slate-700/50 p-4">
              <div className="flex items-start gap-3">
                <div className="h-14 w-14 rounded-xl bg-slate-800 flex items-center justify-center text-2xl flex-shrink-0">
                  {t.icon}
                </div>
                <div className="flex-1">
                  <div className="font-bold text-sm">{t.name}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{t.desc}</div>
                  <div className="flex gap-0.5 mt-1">
                    {Array.from({ length: t.difficulty }).map((_, i) => (
                      <span key={i} className="text-amber-400 text-xs">★</span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-700/50">
                <div className="flex gap-2 text-xs">
                  {t.reward.gold && <span className="text-amber-300">{t.reward.gold}🪙</span>}
                  {t.reward.essence && <span className="text-emerald-300">{t.reward.essence}✦</span>}
                  {t.reward.runestones && <span className="text-purple-300">{t.reward.runestones}◈</span>}
                </div>
                <button
                  onClick={() => {
                    showToast("Territory dungeon dispatched! Rewards in 4 hours.", "success");
                  }}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition active:scale-95"
                >
                  Dispatch
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl bg-slate-900/60 border border-slate-700/50 p-4 text-xs text-slate-400">
          <p className="font-semibold text-emerald-300 mb-1">How Territory Dungeons Work</p>
          <p>Dispatch your squad to a territory. They return after 4 hours with resources. No real-time pressure — perfect for casual play. This is the async alternative to Sanguo TD's removed real-time resource competition mode.</p>
        </div>
      </div>
    </div>
  );
}
