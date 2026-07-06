"use client";
import { useGameStore } from "@/lib/store";
import { useState } from "react";
import { BackButton } from "@/components/game/BackButton";

export function TowerClimbScreen() {
  const player = useGameStore((s) => s.player);
  const setScreen = useGameStore((s) => s.setScreen);
  const setBattleMode = useGameStore((s) => s.setBattleMode);
  const showToast = useGameStore((s) => s.showToast);

  if (!player) return null;
  const nextFloor = player.towerClimbFloor + 1;
  // reward preview
  const goldReward = 50 + nextFloor * 10;
  const essenceReward = 20 + nextFloor * 3;
  const runestoneReward = nextFloor % 5 === 0 ? 20 + nextFloor * 2 : 0;
  const enemyBoost = (1 + nextFloor * 0.12) * 100;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        <BackButton />
        <h1 className="text-2xl font-bold">Tower Climb — Endless PvE</h1>
        <p className="text-xs text-slate-400">Distinct meta from PvP — emphasizes sustained survivability over burst. Each floor scales enemy HP and damage by 12%.</p>

        <div className="rounded-2xl bg-gradient-to-br from-cyan-900/40 to-slate-900 border border-cyan-700/40 p-5">
          <div className="text-center">
            <div className="text-[10px] uppercase tracking-widest text-cyan-400">Current Progress</div>
            <div className="text-5xl font-black mt-1">{player.towerClimbFloor}</div>
            <div className="text-xs text-slate-400 mt-1">floors cleared</div>
          </div>
        </div>

        <div className="rounded-2xl bg-slate-900/60 border border-slate-700/50 p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold">Floor {nextFloor}</h3>
            <div className="text-xs text-amber-400">Enemy Power: {enemyBoost.toFixed(0)}%</div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs text-center mb-4">
            <div className="rounded-lg bg-slate-800/60 p-2">
              <div className="text-amber-400 font-bold">+{goldReward}</div>
              <div className="text-[10px] text-slate-500">Gold</div>
            </div>
            <div className="rounded-lg bg-slate-800/60 p-2">
              <div className="text-emerald-400 font-bold">+{essenceReward}</div>
              <div className="text-[10px] text-slate-500">Essence</div>
            </div>
            <div className="rounded-lg bg-slate-800/60 p-2">
              <div className="text-purple-400 font-bold">+{runestoneReward}</div>
              <div className="text-[10px] text-slate-500">Runestones</div>
            </div>
          </div>
          <button
            onClick={() => {
              setBattleMode("tower");
              setScreen("squad");
            }}
            className="w-full px-4 py-3 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-700 text-white font-bold hover:from-cyan-500 hover:to-blue-600 transition"
          >
            Challenge Floor {nextFloor}
          </button>
        </div>

        <div className="rounded-xl bg-slate-900/60 border border-slate-700/50 p-4 text-xs space-y-2">
          <h3 className="text-sm font-semibold text-slate-300">Tower Climb Strategy</h3>
          <ul className="text-slate-400 space-y-1 list-disc pl-4">
            <li>Enemy HP and damage scale 12% per floor — bring sustained damage and healing</li>
            <li>Each floor rewards gold + essence; every 5th floor also rewards runestones</li>
            <li>Defeat grants the reward and unlocks the next floor</li>
            <li>No life cap — if you lose, you don't lose progress, just retry</li>
            <li>Recommended squad: 2 tanks, 1 healer, 1 sustained DPS, 1 buffer</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
