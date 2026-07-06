"use client";
import { useGameStore } from "@/lib/store";
import { useState } from "react";
import { STAGES, ENEMY_TYPES } from "@/lib/campaign";
import { BackButton } from "@/components/game/BackButton";

const REALM_INFO: Record<string, { label: string; icon: string; color: string; bg: string; desc: string }> = {
  eastern_heavens: { label: "Eastern Heavens", icon: "🏯", color: "#FBBF24", bg: "from-amber-900/40 to-orange-950/60", desc: "Journey through celestial palaces and cherry blossom groves" },
  olympian_peaks: { label: "Olympian Peaks", icon: "🏛", color: "#60A5FA", bg: "from-blue-900/40 to-cyan-950/60", desc: "Climb the marble columns of the gods" },
  neutral_zones: { label: "Shattered Neutral Zones", icon: "💎", color: "#A78BFA", bg: "from-purple-900/40 to-fuchsia-950/60", desc: "Navigate crystal caves and dimensional rifts" },
};

export function CampaignScreen() {
  const player = useGameStore((s) => s.player);
  const setScreen = useGameStore((s) => s.setScreen);
  const setSelectedStageId = useGameStore((s) => s.setSelectedStageId);
  const setBattleMode = useGameStore((s) => s.setBattleMode);
  const [selectedRealm, setSelectedRealm] = useState<"all" | "eastern_heavens" | "olympian_peaks" | "neutral_zones">("all");

  if (!player) return null;

  // Group stages by chapter
  const chapters: Record<number, { realm: string; stages: typeof STAGES }> = {};
  for (const s of STAGES) {
    if (selectedRealm !== "all" && s.realm !== selectedRealm) continue;
    if (s.id > player.campaignStage + 1) continue;
    if (!chapters[s.chapter]) chapters[s.chapter] = { realm: s.realm, stages: [] };
    chapters[s.chapter].stages.push(s);
  }

  const chapterNames = [
    "Journey Begins",
    "Celestial Court",
    "Demon King's Wrath",
    "Olympian Gates",
    "Wrath of the Titans",
    "Hades' Domain",
    "Shattered Rifts",
    "The Final Convergence",
  ];

  return (
    <div className="flex-1 overflow-y-auto relative">
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950 to-slate-900" />
      <div className="relative z-10 max-w-4xl mx-auto px-4 py-6 space-y-4">
        <BackButton />

        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h1 className="text-2xl font-black">Story Campaign</h1>
            <p className="text-xs text-slate-400 mt-1">Stage {player.campaignStage} / 60 · {Object.keys(chapters).length} chapters unlocked</p>
          </div>
        </div>

        {/* Realm filter tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedRealm("all")}
            className={`flex-shrink-0 px-3 py-2 rounded-lg text-xs font-bold transition ${
              selectedRealm === "all" ? "bg-amber-500 text-slate-950" : "bg-slate-800/60 text-slate-300 hover:bg-slate-700"
            }`}
          >
            🌐 All Realms
          </button>
          {Object.entries(REALM_INFO).map(([key, info]) => (
            <button
              key={key}
              onClick={() => setSelectedRealm(key as any)}
              className={`flex-shrink-0 px-3 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                selectedRealm === key ? "text-slate-950" : "bg-slate-800/60 text-slate-300 hover:bg-slate-700"
              }`}
              style={selectedRealm === key ? { background: info.color } : {}}
            >
              {info.icon} {info.label.split(" ")[0]}
            </button>
          ))}
        </div>

        {/* Chapters */}
        <div className="space-y-4">
          {Object.entries(chapters).map(([chNum, data]) => {
            const chapter = parseInt(chNum);
            const realmInfo = REALM_INFO[data.realm];
            const chapterName = chapterNames[chapter - 1] || `Chapter ${chapter}`;
            const isCurrent = data.stages.some((s) => s.id === player.campaignStage + 1);

            return (
              <div key={chapter} className={`rounded-2xl bg-gradient-to-br ${realmInfo.bg} border-2 p-4 ${isCurrent ? "border-amber-500/50 shadow-lg shadow-amber-500/10" : "border-slate-700/50"}`}>
                {/* Chapter header */}
                <div className="flex items-center gap-3 mb-3">
                  <div className="h-12 w-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0" style={{ background: realmInfo.color + "30", border: `2px solid ${realmInfo.color}` }}>
                    {realmInfo.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[10px] uppercase tracking-wider font-bold" style={{ color: realmInfo.color }}>
                      Chapter {chapter} · {realmInfo.label}
                    </div>
                    <div className="font-bold text-base truncate">{chapterName}</div>
                    <div className="text-[11px] text-slate-400">{data.stages.length} stages · {data.stages.filter((s) => s.id <= player.campaignStage).length} cleared</div>
                  </div>
                  {isCurrent && (
                    <div className="px-2 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-bold animate-pulse">
                      ▶ CURRENT
                    </div>
                  )}
                </div>

                {/* Stages grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {data.stages.map((stage) => {
                    const isUnlocked = stage.id <= player.campaignStage + 1;
                    const isCleared = stage.id <= player.campaignStage;
                    const isBoss = stage.stageInChapter === 8 || (stage.chapter >= 6 && stage.stageInChapter === 7);

                    return (
                      <button
                        key={stage.id}
                        disabled={!isUnlocked}
                        onClick={() => {
                          setSelectedStageId(stage.id);
                          setBattleMode("campaign");
                          setScreen("squad");
                        }}
                        className={`relative rounded-xl p-2.5 text-left transition border-2 ${
                          !isUnlocked ? "opacity-40 cursor-not-allowed border-slate-800 bg-slate-900/40"
                          : isCleared ? "border-emerald-500/40 bg-emerald-950/30 hover:scale-[1.03]"
                          : "border-amber-500/50 bg-amber-950/30 hover:scale-[1.03] cursor-pointer"
                        }`}
                      >
                        {/* Stage number badge */}
                        <div className="flex items-center justify-between mb-1">
                          <div className="text-[10px] font-bold text-slate-400">STAGE {stage.stageInChapter}</div>
                          {isBoss && <span className="text-xs">💀</span>}
                          {isCleared && <span className="text-xs text-emerald-400">✓</span>}
                        </div>

                        {/* Difficulty stars */}
                        <div className="flex gap-0.5 mb-1.5">
                          {Array.from({ length: stage.difficulty }).map((_, i) => (
                            <span key={i} className="text-amber-400 text-[10px]">★</span>
                          ))}
                        </div>

                        {/* Rewards */}
                        <div className="flex items-center gap-1.5 text-[10px]">
                          <span className="text-amber-300">{stage.firstClearGold}</span>
                          <span className="text-slate-500">🪙</span>
                          <span className="text-emerald-300 ml-1">{stage.firstClearEssence}</span>
                          <span className="text-slate-500">✦</span>
                          {stage.firstClearRunestone > 0 && (
                            <>
                              <span className="text-purple-300 ml-1">{stage.firstClearRunestone}</span>
                              <span className="text-slate-500">◈</span>
                            </>
                          )}
                        </div>

                        {/* Status indicator */}
                        {!isUnlocked && <div className="absolute top-1.5 right-1.5 text-slate-600 text-xs">🔒</div>}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Yggdrasil event teaser */}
        <button
          onClick={() => setScreen("yggdrasil_event")}
          className="w-full rounded-2xl border-2 border-emerald-500/50 bg-gradient-to-r from-emerald-950/60 to-teal-950/60 p-4 flex items-center justify-between hover:scale-[1.01] transition"
        >
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-emerald-500/20 flex items-center justify-center text-2xl">🌳</div>
            <div>
              <div className="text-emerald-300 font-bold text-sm">Yggdrasil Rift — Limited Event</div>
              <div className="text-xs text-slate-400">5 Norse stages · Exclusive Spirit Valkyrie hero · {player.yggdrasilShards || 0} ◈ shards</div>
            </div>
          </div>
          <div className="text-emerald-300 text-sm font-bold">→</div>
        </button>
      </div>
    </div>
  );
}
