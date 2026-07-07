"use client";
import { useGameStore } from "@/lib/store";
import { useEffect, useState } from "react";
import { HEROES, HERO_BY_ID, RARITY_COLORS, PANtheon_LABEL, ROLE_LABEL, ELEMENT_LABEL, ELEMENT_COLOR, ELEMENT_ICON } from "@/lib/heroes";
import { HeroPortrait } from "@/components/game/HeroPortrait";

export function MainMenu() {
  const player = useGameStore((s) => s.player);
  const heroes = useGameStore((s) => s.heroes);
  const setScreen = useGameStore((s) => s.setScreen);
  const showToast = useGameStore((s) => s.showToast);
  const refreshPlayer = useGameStore((s) => s.refreshPlayer);
  const [dailyInfo, setDailyInfo] = useState<{ canClaim: boolean; day: number } | null>(null);
  const [menuBgOk, setMenuBgOk] = useState(false);
  const [carouselIdx, setCarouselIdx] = useState(0);

  useEffect(() => {
    const img = new Image();
    img.src = "/ui/menu_bg.png";
    img.onload = () => setMenuBgOk(true);
    img.onerror = () => setMenuBgOk(false);
  }, []);

  useEffect(() => {
    const lastClaim = localStorage.getItem("apothica_last_daily_claim") || "";
    const today = new Date().toISOString().slice(0, 10);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDailyInfo({ canClaim: lastClaim !== today, day: (player?.sevenDayLogin || 0) + 1 });
  }, [player]);

  // Hero carousel — rotate through legendary/epic heroes
  const showcaseHeroes = HEROES.filter((h) => h.rarity === "legendary" || h.rarity === "epic").slice(0, 8);
  useEffect(() => {
    const interval = setInterval(() => {
      setCarouselIdx((i) => (i + 1) % Math.max(1, showcaseHeroes.length));
    }, 4000);
    return () => clearInterval(interval);
  }, [showcaseHeroes.length]);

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

  // Menu sections
  const primaryActions = [
    {
      id: "campaign", label: "Story Campaign", icon: "📜",
      desc: `Continue your journey · Stage ${player.campaignStage}/60`,
      color: "from-amber-600/80 to-orange-700/80", border: "border-amber-500/50",
      unlocked: true, big: true,
    },
    {
      id: "gacha", label: "Summon", icon: "✨",
      desc: "Pull heroes · 2.5% Legendary",
      color: "from-purple-600/80 to-fuchsia-700/80", border: "border-purple-500/50",
      unlocked: true, big: true,
    },
  ];

  const secondaryActions = [
    { id: "hero_roster", label: "Heroes", icon: "🛡", desc: `${heroes.length} owned`, color: "from-emerald-600/70 to-teal-700/70", unlocked: true },
    { id: "squad", label: "Squad", icon: "⚔", desc: "Edit loadout", color: "from-blue-600/70 to-cyan-700/70", unlocked: true },
    { id: "runes", label: "Runes", icon: "🔮", desc: "Craft & equip", color: "from-indigo-600/70 to-purple-700/70", unlocked: true },
    { id: "tower_climb", label: "Tower Climb", icon: "🗼", desc: `Floor ${player.towerClimbFloor}`, color: "from-cyan-600/70 to-blue-700/70", unlocked: player.level >= 20 || player.towerClimbFloor > 0 || player.campaignStage >= 10 },
    { id: "pvp", label: "Arena", icon: "⚔", desc: `${player.rankedRating} CR`, color: "from-red-600/70 to-rose-700/70", unlocked: player.level >= 25 || player.campaignStage >= 15 },
    { id: "inner_city", label: "Inner City", icon: "🏰", desc: "Resource gen", color: "from-stone-600/70 to-amber-700/70", unlocked: player.level >= 15 || player.campaignStage >= 8 },
    { id: "territory_dungeons", label: "Territory", icon: "🗺", desc: "Async PvE", color: "from-teal-600/70 to-cyan-700/70", unlocked: player.level >= 30 || player.campaignStage >= 30 },
    { id: "guild", label: "Guild", icon: "👥", desc: "Co-op raid", color: "from-orange-600/70 to-red-700/70", unlocked: true },
    { id: "yggdrasil_event", label: "Yggdrasil", icon: "🌳", desc: `${player.yggdrasilShards || 0} ◈`, color: "from-emerald-600/70 to-teal-700/70", unlocked: true },
    { id: "battle_pass", label: "Battle Pass", icon: "🎖", desc: player.battlePassOwned ? "Premium" : "Free", color: "from-yellow-600/70 to-amber-700/70", unlocked: true },
    { id: "daily_challenges", label: "Challenges", icon: "🎯", desc: "3 daily", color: "from-rose-600/70 to-pink-700/70", unlocked: true },
    { id: "achievements", label: "Awards", icon: "🏅", desc: "20 to earn", color: "from-amber-600/70 to-yellow-700/70", unlocked: true },
    { id: "leaderboard", label: "Ranks", icon: "🏆", desc: "Top 50", color: "from-pink-600/70 to-rose-700/70", unlocked: true },
    { id: "shop", label: "Shop", icon: "💎", desc: `${player.gems} gems`, color: "from-fuchsia-600/70 to-pink-700/70", unlocked: true },
  ];

  return (
    <div className="flex-1 overflow-y-auto relative">
      {/* Background */}
      <div
        className="fixed inset-0 bg-cover bg-center"
        style={{
          backgroundImage: menuBgOk ? "url('/ui/menu_bg.png')" : "none",
          background: menuBgOk ? undefined : "linear-gradient(135deg, #0f0a1e 0%, #1a1030 50%, #0a0a1e 100%)",
          filter: menuBgOk ? "brightness(0.4) saturate(1.2)" : "none",
        }}
      />
      <div className="fixed inset-0 bg-gradient-to-b from-slate-950/60 via-slate-950/70 to-slate-950/90" />

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Player header card */}
        <div className="rounded-2xl bg-slate-900/80 backdrop-blur-md border border-amber-500/30 p-4 flex items-center gap-4 shadow-xl">
          <div className="h-14 w-14 rounded-xl bg-gradient-to-br from-amber-500 to-purple-700 flex items-center justify-center text-xl font-bold shadow-lg border-2 border-amber-300/40">
            {player.username.slice(0, 2).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-bold text-base truncate">{player.username}</div>
            <div className="text-xs text-slate-400 flex items-center gap-2 flex-wrap">
              <span className="text-amber-400">Lv {player.level}</span>
              <span className="text-slate-600">·</span>
              <span className="text-purple-300">{player.rankedRating} CR</span>
              <span className="text-slate-600">·</span>
              <span className="text-emerald-300">{player.pvpWins}W {player.pvpLosses}L</span>
            </div>
            {/* XP bar */}
            <div className="h-1.5 rounded-full bg-slate-800 mt-1.5 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-amber-500 to-purple-500" style={{ width: `${(player.xp % 200) / 2}%` }} />
            </div>
          </div>
          {/* Currency quick view */}
          <div className="flex gap-1.5 text-xs">
            <div className="px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold">{player.gold.toLocaleString()}</div>
            <div className="px-2 py-1 rounded-lg bg-pink-500/15 border border-pink-500/30 text-pink-300 font-bold">{player.gems}</div>
          </div>
        </div>

        {/* Daily claim banner */}
        {dailyInfo?.canClaim && (
          <button
            onClick={claimDaily}
            className="w-full text-left rounded-2xl border-2 border-amber-500/60 bg-gradient-to-r from-amber-950/80 to-purple-950/80 p-4 flex items-center justify-between hover:scale-[1.01] transition shadow-lg"
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-amber-500/30 flex items-center justify-center text-xl">🎁</div>
              <div>
                <div className="text-amber-300 font-bold text-sm">Day {Math.min(dailyInfo.day, 7)} Login Reward</div>
                <div className="text-xs text-slate-300 mt-0.5">
                  {dailyInfo.day <= 7 ? "Claim your free hero + currency!" : "Daily login reward available!"}
                </div>
              </div>
            </div>
            <div className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-bold text-sm">Claim →</div>
          </button>
        )}

        {/* Hero showcase carousel */}
        <div className="rounded-2xl bg-slate-900/80 backdrop-blur-md border border-purple-500/30 p-4 shadow-xl">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-purple-300 uppercase tracking-wider">Hero Spotlight</h2>
            <button onClick={() => setScreen("hero_roster")} className="text-xs text-amber-400 hover:underline">View All →</button>
          </div>
          <div className="relative h-32 sm:h-40 rounded-xl overflow-hidden">
            {showcaseHeroes.map((hero, i) => (
              <div
                key={hero.id}
                className={`absolute inset-0 flex items-center gap-4 transition-all duration-700 ${
                  i === carouselIdx ? "opacity-100 translate-x-0" : "opacity-0 translate-x-8 pointer-events-none"
                }`}
                style={{ background: `linear-gradient(135deg, ${hero.color}30, transparent 70%)` }}
              >
                <div className="h-24 w-24 sm:h-32 sm:w-32 rounded-xl overflow-hidden border-2 flex-shrink-0" style={{ borderColor: RARITY_COLORS[hero.rarity] }}>
                  <HeroPortrait heroId={hero.id} name={hero.name} color={hero.color} size={128} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-bold" style={{ background: RARITY_COLORS[hero.rarity] + "30", color: RARITY_COLORS[hero.rarity] }}>
                      {hero.rarity.toUpperCase()}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: ELEMENT_COLOR[hero.element] + "30", color: ELEMENT_COLOR[hero.element] }}>
                      {ELEMENT_ICON[hero.element]} {ELEMENT_LABEL[hero.element]}
                    </span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black truncate" style={{ color: hero.color }}>{hero.name}</h3>
                  <div className="text-xs text-slate-400 mb-1">{PANtheon_LABEL[hero.pantheon]} · {ROLE_LABEL[hero.role]}</div>
                  <p className="text-xs text-slate-300 line-clamp-2 italic hidden sm:block">"{hero.lore}"</p>
                  <div className="mt-1 text-[11px] text-amber-300/80">⚡ {hero.skillName}</div>
                </div>
              </div>
            ))}
            {/* Carousel dots */}
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
              {showcaseHeroes.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCarouselIdx(i)}
                  className={`h-1.5 rounded-full transition-all ${i === carouselIdx ? "w-6 bg-amber-400" : "w-1.5 bg-slate-600"}`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Primary actions — big cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {primaryActions.map((a) => (
            <button
              key={a.id}
              onClick={() => a.unlocked ? setScreen(a.id as any) : showToast("Progress further to unlock", "info")}
              className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${a.color} border-2 ${a.border} p-5 text-left transition hover:scale-[1.02] shadow-xl group`}
            >
              <div className="absolute top-2 right-2 text-4xl opacity-30 group-hover:opacity-50 group-hover:scale-110 transition-all">{a.icon}</div>
              <div className="relative">
                <div className="text-lg font-black mb-1">{a.label}</div>
                <div className="text-xs text-white/80">{a.desc}</div>
                {!a.unlocked && <div className="text-[10px] mt-2 px-2 py-0.5 rounded-full bg-black/40 inline-block">🔒 Locked</div>}
              </div>
            </button>
          ))}
        </div>

        {/* Secondary actions — grid */}
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {secondaryActions.map((a) => (
            <button
              key={a.id}
              onClick={() => a.unlocked ? setScreen(a.id as any) : showToast("Progress further to unlock", "info")}
              className={`relative rounded-xl bg-gradient-to-br ${a.color} border border-white/10 p-3 text-center transition hover:scale-[1.05] ${!a.unlocked ? "opacity-50" : ""}`}
            >
              <div className="text-2xl mb-1">{a.icon}</div>
              <div className="text-xs font-bold truncate">{a.label}</div>
              <div className="text-[10px] text-white/70 truncate">{a.desc}</div>
              {!a.unlocked && <div className="absolute top-1 right-1 text-[9px]">🔒</div>}
            </button>
          ))}
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center text-[10px] text-slate-500 pt-2 pb-4">
          <button onClick={() => setScreen("settings")} className="hover:text-slate-300 transition flex items-center gap-1">
            ⚙ Settings
          </button>
          <div>Project Apothica v1.2 · Soft Launch Build</div>
        </div>
      </div>
    </div>
  );
}
