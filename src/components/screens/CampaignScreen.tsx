"use client";
import { useGameStore } from "@/lib/store";
import { useState, useEffect } from "react";
import { STAGES } from "@/lib/campaign";
import { BackButton } from "@/components/game/BackButton";

export function CampaignScreen() {
  const player = useGameStore((s) => s.player);
  const setScreen = useGameStore((s) => s.setScreen);
  const setSelectedStageId = useGameStore((s) => s.setSelectedStageId);
  const setBattleMode = useGameStore((s) => s.setBattleMode);
  const [filter, setFilter] = useState<"all" | "eastern_heavens" | "olympian_peaks" | "neutral_zones">("all");

  if (!player) return null;

  const visibleStages = STAGES.filter((s) => s.id <= player.campaignStage + 1 && (filter === "all" || s.realm === filter));

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 py-6 space-y-4">
        <BackButton />
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h1 className="text-2xl font-bold">Story Campaign</h1>
          <div className="flex gap-1 text-xs">
            {(["all", "eastern_heavens", "olympian_peaks", "neutral_zones"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-2 py-1 rounded-md ${filter === f ? "bg-amber-500 text-slate-950 font-semibold" : "bg-slate-800/60 text-slate-300"}`}
              >
                {f === "all" ? "All" : f === "eastern_heavens" ? "Eastern" : f === "olympian_peaks" ? "Olympian" : "Neutral"}
              </button>
            ))}
          </div>
        </div>
        <p className="text-xs text-slate-400">
          Progress: Stage {player.campaignStage} / 60 · {visibleStages.length} stages shown
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {visibleStages.map((stage) => {
            const isUnlocked = stage.id <= player.campaignStage + 1;
            const isCleared = stage.id <= player.campaignStage;
            const isBoss = stage.stageInChapter === (stage.chapter === 7 ? 8 : stage.chapter === 6 ? 7 : 8); // simplified
            const realmColor =
              stage.realm === "eastern_heavens" ? "from-amber-700/40 to-orange-900/60 border-amber-700/50"
              : stage.realm === "olympian_peaks" ? "from-sky-700/40 to-blue-900/60 border-sky-700/50"
              : "from-purple-700/40 to-fuchsia-900/60 border-purple-700/50";
            return (
              <button
                key={stage.id}
                disabled={!isUnlocked}
                onClick={() => {
                  setSelectedStageId(stage.id);
                  setBattleMode("campaign");
                  setScreen("squad");
                }}
                className={`text-left rounded-xl bg-gradient-to-br ${realmColor} border p-3 transition ${isUnlocked ? "hover:scale-[1.02] cursor-pointer" : "opacity-40 cursor-not-allowed"}`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">Ch {stage.chapter} · Stage {stage.stageInChapter}</div>
                    <div className="font-bold text-sm mt-0.5">{stage.name.split("—")[1]?.trim() || stage.name}</div>
                  </div>
                  <div className="flex gap-0.5">
                    {Array.from({ length: stage.difficulty }).map((_, i) => (
                      <span key={i} className="text-amber-400 text-xs">★</span>
                    ))}
                  </div>
                </div>
                <p className="text-[11px] text-slate-300 mt-1.5 line-clamp-2">{stage.description}</p>
                <div className="flex items-center justify-between mt-2 text-[10px]">
                  <div className="flex gap-2">
                    <span className="text-amber-300">{stage.firstClearGold}🪙</span>
                    <span className="text-emerald-300">{stage.firstClearEssence}✦</span>
                    {stage.firstClearRunestone > 0 && <span className="text-purple-300">{stage.firstClearRunestone}◈</span>}
                  </div>
                  {isCleared ? (
                    <span className="text-emerald-400 font-bold">✓ CLEARED</span>
                  ) : isUnlocked ? (
                    <span className="text-amber-400 font-bold">▶ READY</span>
                  ) : (
                    <span className="text-slate-500">🔒</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
