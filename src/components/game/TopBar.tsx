"use client";
import { useGameStore } from "@/lib/store";

export function TopBar() {
  const player = useGameStore((s) => s.player);
  const setScreen = useGameStore((s) => s.setScreen);
  const refreshPlayer = useGameStore((s) => s.refreshPlayer);
  if (!player) return null;

  return (
    <header className="sticky top-0 z-50 backdrop-blur-lg bg-slate-950/80 border-b border-slate-800/80">
      <div className="flex items-center justify-between px-3 sm:px-5 py-2 gap-2">
        {/* Logo */}
        <button
          onClick={() => { setScreen("main_menu"); refreshPlayer(); }}
          className="flex items-center gap-2 hover:opacity-80 transition flex-shrink-0"
        >
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-amber-500 via-orange-500 to-purple-700 flex items-center justify-center text-sm font-bold shadow-lg border border-amber-300/30">
            ⚔
          </div>
          <span className="font-bold text-sm hidden sm:inline bg-gradient-to-r from-amber-300 to-purple-300 bg-clip-text text-transparent">
            Mythic Vanguard
          </span>
        </button>

        {/* Currency chips */}
        <div className="flex items-center gap-1 sm:gap-1.5 text-xs">
          <CurrencyChip icon="🪙" value={player.gold} color="text-amber-300" border="border-amber-500/30" bg="bg-amber-500/10" />
          <CurrencyChip icon="✦" value={player.essenceShards} color="text-emerald-300" border="border-emerald-500/30" bg="bg-emerald-500/10" />
          <CurrencyChip icon="◈" value={player.runestones} color="text-purple-300" border="border-purple-500/30" bg="bg-purple-500/10" />
          {(player as any).yggdrasilShards > 0 && (
            <button
              onClick={() => setScreen("yggdrasil_event")}
              className="px-2 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 transition"
            >
              <span className="text-emerald-300 font-bold">{(player as any).yggdrasilShards}</span>
              <span className="text-[9px] text-slate-500 ml-1">◈</span>
            </button>
          )}
          <button
            onClick={() => setScreen("shop")}
            className="px-2 py-1 rounded-md bg-pink-500/10 border border-pink-500/30 hover:bg-pink-500/20 transition flex items-center gap-1"
          >
            <span className="text-pink-300 font-bold">{player.gems}</span>
            <span className="text-[10px]">💎</span>
          </button>
        </div>

        {/* Player avatar */}
        <button
          onClick={() => setScreen("hero_roster")}
          className="flex items-center gap-2 hover:opacity-80 transition flex-shrink-0"
        >
          <div className="text-right hidden sm:block">
            <div className="text-xs font-semibold leading-tight">{player.username}</div>
            <div className="text-[10px] text-slate-400 leading-tight">Lv {player.level} · {player.rankedRating} CR</div>
          </div>
          <div className="h-8 w-8 rounded-full bg-gradient-to-br from-amber-500 to-purple-700 flex items-center justify-center text-xs font-bold shadow-md border border-amber-300/30">
            {player.username.slice(0, 2).toUpperCase()}
          </div>
        </button>
      </div>
    </header>
  );
}

function CurrencyChip({ icon, value, color, border, bg }: { icon: string; value: number; color: string; border: string; bg: string }) {
  return (
    <div className={`px-2 py-1 rounded-md ${bg} border ${border} flex items-center gap-1`}>
      <span className="text-[11px]">{icon}</span>
      <span className={`font-bold ${color} text-xs`}>{value.toLocaleString()}</span>
    </div>
  );
}
