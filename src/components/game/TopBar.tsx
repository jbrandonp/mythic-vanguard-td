"use client";
import { useGameStore } from "@/lib/store";

export function TopBar() {
  const player = useGameStore((s) => s.player);
  const setScreen = useGameStore((s) => s.setScreen);
  const refreshPlayer = useGameStore((s) => s.refreshPlayer);
  if (!player) return null;
  return (
    <header className="sticky top-0 z-50 backdrop-blur-md bg-slate-950/80 border-b border-slate-800">
      <div className="flex items-center justify-between px-3 sm:px-6 py-2 gap-2">
        <button
          onClick={() => { setScreen("main_menu"); refreshPlayer(); }}
          className="flex items-center gap-2 hover:opacity-80 transition"
        >
          <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-amber-500 to-purple-700 flex items-center justify-center text-sm font-bold">
            ⚔
          </div>
          <span className="font-bold text-sm hidden sm:inline">Mythic Vanguard TD</span>
        </button>

        <div className="flex items-center gap-1 sm:gap-2 text-xs">
          <CurrencyChip label="GOLD" value={player.gold} color="text-amber-400" />
          <CurrencyChip label="ESS" value={player.essenceShards} color="text-emerald-400" />
          <CurrencyChip label="RUNE" value={player.runestones} color="text-purple-400" />
          {(player as any).yggdrasilShards > 0 && (
            <button
              onClick={() => setScreen("yggdrasil_event")}
              className="px-2 py-1 rounded-md bg-slate-800/60 border border-emerald-500/30 hover:bg-emerald-500/20 transition"
            >
              <span className="text-emerald-400 font-bold">{(player as any).yggdrasilShards}</span>
              <span className="text-[9px] text-slate-500 ml-1">◈</span>
            </button>
          )}
          <button
            onClick={() => setScreen("shop")}
            className="px-2 py-1 rounded-md bg-slate-800/60 border border-pink-500/30 hover:bg-pink-500/20 transition"
          >
            <span className="text-pink-400 font-bold">{player.gems}</span>
            <span className="text-[9px] text-slate-500 ml-1">GEMS</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="text-right hidden sm:block">
            <div className="text-xs font-semibold">{player.username}</div>
            <div className="text-[10px] text-slate-400">Lvl {player.level} · {player.rankedRating} CR</div>
          </div>
          <div className="h-8 w-8 rounded-full bg-gradient-to-br from-amber-500 to-purple-700 flex items-center justify-center text-xs font-bold">
            {player.username.slice(0, 2).toUpperCase()}
          </div>
        </div>
      </div>
    </header>
  );
}

function CurrencyChip({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="px-2 py-1 rounded-md bg-slate-800/60 border border-slate-700/50">
      <span className={`font-bold ${color}`}>{value.toLocaleString()}</span>
      <span className="text-[9px] text-slate-500 ml-1">{label}</span>
    </div>
  );
}
