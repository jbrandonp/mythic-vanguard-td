"use client";
import { useGameStore } from "@/lib/store";
import { useEffect, useState } from "react";

export function MainMenu() {
  const player = useGameStore((s) => s.player);
  const setScreen = useGameStore((s) => s.setScreen);
  const showToast = useGameStore((s) => s.showToast);
  const refreshPlayer = useGameStore((s) => s.refreshPlayer);
  const [dailyInfo, setDailyInfo] = useState<{ canClaim: boolean; day: number } | null>(null);

  // Check daily claim eligibility
  useEffect(() => {
    const token = useGameStore.getState().token;
    if (!token) return;
    // We just check lastClaimDate vs today via /api/daily/claim (but that claims it)
    // Instead, derive from player.sevenDayLogin + local last-claim key
    const lastClaim = localStorage.getItem("apothica_last_daily_claim") || "";
    const today = new Date().toISOString().slice(0, 10);
    setDailyInfo({ canClaim: lastClaim !== today, day: (player?.sevenDayLogin || 0) + 1 });
  }, [player]);

  const claimDaily = async () => {
    const token = useGameStore.getState().token;
    if (!token) return;
    try {
      const res = await fetch("/api/daily/claim", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.claimed) {
        localStorage.setItem("apothica_last_daily_claim", new Date().toISOString().slice(0, 10));
        showToast(`Day ${data.day}: ${data.message}`, "success");
        await refreshPlayer();
        setDailyInfo({ canClaim: false, day: data.day });
      } else {
        showToast(data.message || "Already claimed today", "info");
        setDailyInfo({ canClaim: false, day: data.day });
      }
    } catch (e: any) {
      showToast(e.message || "Claim failed", "error");
    }
  };

  if (!player) return null;

  // Define menu items
  const menu = [
    {
      id: "campaign", label: "Story Campaign", icon: "📜", color: "from-amber-600 to-orange-700",
      desc: `Stage ${player.campaignStage}/60 — Continue your journey through Aethermoor.`,
      unlocked: true,
    },
    {
      id: "tower_climb", label: "Tower Climb", icon: "🗼", color: "from-cyan-600 to-blue-700",
      desc: `Endless PvE ladder. Current floor: ${player.towerClimbFloor}.`,
      unlocked: player.level >= 20 || player.towerClimbFloor > 0 || player.campaignStage >= 10,
    },
    {
      id: "pvp", label: "Ranked Arena", icon: "⚔", color: "from-red-600 to-rose-700",
      desc: `PvP squad battles. Rating: ${player.rankedRating}. ${player.pvpWins}W / ${player.pvpLosses}L.`,
      unlocked: player.level >= 25 || player.campaignStage >= 15,
    },
    {
      id: "hero_roster", label: "Hero Roster", icon: "🛡", color: "from-emerald-600 to-teal-700",
      desc: `Level up and customize your ${useGameStore.getState().heroes.length} heroes.`,
      unlocked: true,
    },
    {
      id: "gacha", label: "Summon", icon: "✨", color: "from-purple-600 to-fuchsia-700",
      desc: `Pull heroes. 2.5% Legendary · Soft pity 60 · Hard pity 75.`,
      unlocked: true,
    },
    {
      id: "runes", label: "Rune Workshop", icon: "🔮", color: "from-indigo-600 to-purple-700",
      desc: "Craft and equip runes with readable effects.",
      unlocked: true,
    },
    {
      id: "inner_city", label: "Inner City", icon: "🏰", color: "from-stone-600 to-amber-700",
      desc: "Resource base-building and tech tree.",
      unlocked: player.level >= 15 || player.campaignStage >= 8,
    },
    {
      id: "battle_pass", label: "Battle Pass", icon: "🎖", color: "from-yellow-600 to-amber-700",
      desc: `Seasonal rewards. ${player.battlePassOwned ? "Premium owned" : "Free track active"}.`,
      unlocked: true,
    },
    {
      id: "leaderboard", label: "Leaderboard", icon: "🏆", color: "from-pink-600 to-rose-700",
      desc: "Top Wardens across Aethermoor.",
      unlocked: true,
    },
    {
      id: "shop", label: "Shop", icon: "💎", color: "from-fuchsia-600 to-pink-700",
      desc: "Currency packs, cosmetics, battle pass.",
      unlocked: true,
    },
    {
      id: "yggdrasil_event", label: "Yggdrasil Rift", icon: "🌳", color: "from-emerald-600 to-teal-700",
      desc: `Limited-time Norse event! ${player.yggdrasilShards || 0} ◈ shards collected.`,
      unlocked: true,
    },
    {
      id: "daily_challenges", label: "Daily Challenges", icon: "🎯", color: "from-rose-600 to-pink-700",
      desc: "3 rotating challenges — refresh every 24 hours. Claim your rewards!",
      unlocked: true,
    },
    {
      id: "achievements", label: "Achievements", icon: "🏅", color: "from-yellow-600 to-amber-700",
      desc: "20 achievements to unlock. Claim gem rewards for each milestone.",
      unlocked: true,
    },
  ];

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Daily login banner */}
        {dailyInfo?.canClaim && (
          <div className="rounded-2xl border-2 border-amber-500/60 bg-gradient-to-r from-amber-950/80 to-purple-950/80 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <div className="text-amber-300 font-bold text-sm">Day {Math.min(dailyInfo.day, 7)} Login Reward</div>
              <div className="text-xs text-slate-300 mt-1">
                {dailyInfo.day <= 7 ? "Claim your daily hero + currency gift!" : "Daily login reward available!"}
              </div>
            </div>
            <button
              onClick={claimDaily}
              className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-bold text-sm hover:bg-amber-400 transition"
            >
              Claim
            </button>
          </div>
        )}

        {/* Yggdrasil event banner */}
        <button
          onClick={() => setScreen("yggdrasil_event")}
          className="w-full text-left rounded-2xl border-2 border-emerald-500/60 bg-gradient-to-r from-emerald-950/80 to-teal-950/80 p-4 sm:p-5 hover:scale-[1.01] transition"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-emerald-300 font-bold text-sm flex items-center gap-2">
                <span className="text-lg">🌳</span>
                <span>Limited-Time Event: Festival of Heavens — Yggdrasil Rift</span>
              </div>
              <div className="text-xs text-slate-300 mt-1">
                Norse realm teaser! 5 new stages, new enemies, exclusive Spirit Valkyrie hero. {player.yggdrasilShards || 0} ◈ shards collected.
              </div>
            </div>
            <div className="text-emerald-300 text-sm font-bold whitespace-nowrap">Enter →</div>
          </div>
        </button>

        {/* Hero banner */}
        <div className="rounded-2xl bg-gradient-to-br from-purple-900/60 via-slate-900/60 to-amber-900/40 border border-slate-700/50 p-6 sm:p-8">
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl bg-gradient-to-br from-amber-500 to-purple-700 flex items-center justify-center text-3xl sm:text-4xl font-bold shadow-xl">
              ⚔
            </div>
            <div className="flex-1">
              <h2 className="text-xl sm:text-2xl font-bold">Welcome back, Warden {player.username}</h2>
              <p className="text-sm text-slate-300 mt-1">
                Level {player.level} · {player.xp} XP · Campaign Stage {player.campaignStage} · Tower Floor {player.towerClimbFloor}
              </p>
              <div className="flex flex-wrap gap-2 mt-2 text-[10px] sm:text-xs">
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300">{player.pvpWins}W {player.pvpLosses}L · {player.rankedRating} CR</span>
                <span className="px-2 py-0.5 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300">{player.totalPulls} pulls · Pity {player.pityCounterLegendary}/75</span>
              </div>
            </div>
          </div>
        </div>

        {/* Menu grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {menu.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                if (item.unlocked) {
                  setScreen(item.id as any);
                } else {
                  showToast("Unlock this feature by progressing further.", "info");
                }
              }}
              className={`group relative overflow-hidden rounded-xl bg-gradient-to-br ${item.color} p-4 text-left transition hover:scale-[1.02] hover:shadow-2xl ${!item.unlocked ? "opacity-50" : ""}`}
            >
              <div className="absolute top-2 right-2 text-2xl sm:text-3xl opacity-40 group-hover:opacity-70 transition">
                {item.icon}
              </div>
              <div className="relative">
                <div className="font-bold text-base sm:text-lg">{item.label}</div>
                <div className="text-xs text-white/80 mt-1 leading-snug">{item.desc}</div>
                {!item.unlocked && (
                  <div className="text-[10px] mt-2 px-2 py-0.5 rounded-full bg-black/40 inline-block">🔒 Locked</div>
                )}
              </div>
            </button>
          ))}
        </div>

        {/* Bottom row */}
        <div className="flex justify-between items-center text-xs text-slate-500 pt-2">
          <button onClick={() => setScreen("settings")} className="hover:text-slate-300 transition">⚙ Settings</button>
          <div>Project Apothica v1.0 · Soft Launch Build</div>
        </div>
      </div>
    </div>
  );
}
