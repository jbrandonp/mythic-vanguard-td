"use client";
import { useGameStore } from "@/lib/store";
import { useEffect, useState } from "react";
import { BackButton } from "@/components/game/BackButton";

export function LeaderboardScreen() {
  const player = useGameStore((s) => s.player);
  const [board, setBoard] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/leaderboard").then((r) => r.json()).then((d) => setBoard(d.leaderboard || []));
  }, []);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        <BackButton />
        <h1 className="text-2xl font-bold">Global Leaderboard</h1>

        <div className="space-y-1">
          {board.map((entry, i) => {
            const isMe = player && entry.id === player.id;
            const rank = i + 1;
            const medal = rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : `#${rank}`;
            return (
              <div
                key={entry.id + i}
                className={`flex items-center justify-between rounded-lg border p-3 ${isMe ? "border-amber-500 bg-amber-500/10" : "border-slate-700/50 bg-slate-900/60"}`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 text-center font-bold text-sm">
                    {typeof medal === "string" && medal.length > 2 ? medal : medal}
                  </div>
                  <div>
                    <div className="font-semibold text-sm">{entry.username} {isMe && <span className="text-[10px] text-amber-400">(YOU)</span>}</div>
                    <div className="text-[10px] text-slate-400">Lvl {entry.level} · {entry.isAI ? "AI" : "Player"}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-amber-400 font-bold text-sm">{entry.rankedRating}</div>
                  <div className="text-[10px] text-slate-400">{entry.pvpWins}W / {entry.pvpLosses}L</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
