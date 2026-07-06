"use client";
import { useGameStore } from "@/lib/store";
import { useEffect, useState } from "react";
import { BackButton } from "@/components/game/BackButton";
import { HERO_BY_ID, RARITY_COLORS } from "@/lib/heroes";

export function BattlePassScreen() {
  const token = useGameStore((s) => s.token);
  const player = useGameStore((s) => s.player);
  const refreshPlayer = useGameStore((s) => s.refreshPlayer);
  const showToast = useGameStore((s) => s.showToast);
  const [state, setState] = useState<any>(null);

  const load = () => {
    if (!token) return;
    fetch("/api/battlepass/state", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then(setState);
  };

  useEffect(() => { load(); }, [token]);

  if (!state || !player) return <div className="flex-1 flex items-center justify-center">Loading...</div>;

  const buy = async () => {
    const res = await fetch("/api/battlepass/state", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action: "buy" }),
    });
    const data = await res.json();
    if (data.success) {
      showToast("Premium track unlocked!", "success");
      await refreshPlayer();
      load();
    } else {
      showToast(data.error || "Failed", "error");
    }
  };

  const claim = async (tier: number, track: "free" | "premium") => {
    const res = await fetch("/api/battlepass/state", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action: "claim", tier, track }),
    });
    const data = await res.json();
    if (data.success) {
      showToast(`Claimed tier ${tier} (${track})!`, "success");
      await refreshPlayer();
      load();
    } else {
      showToast(data.error || "Failed", "error");
    }
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
        <BackButton />
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Battle Pass — Season 1</h1>
          {!state.owned ? (
            <button onClick={buy} className="px-4 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-purple-600 text-white font-bold text-sm hover:from-amber-400 hover:to-purple-500">
              Unlock Premium (1000 💎)
            </button>
          ) : (
            <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold">PREMIUM ACTIVE</span>
          )}
        </div>

        {/* Progress */}
        <div className="rounded-xl bg-slate-900/60 border border-slate-700/50 p-4">
          <div className="flex items-center justify-between text-xs mb-2">
            <span>Tier {state.currentTier} / {state.maxTier}</span>
            <span>{state.xpInTier} / {state.xpPerTier} XP</span>
          </div>
          <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-amber-500 to-purple-600" style={{ width: `${(state.xpInTier / state.xpPerTier) * 100}%` }} />
          </div>
          <div className="text-[10px] text-slate-500 mt-1">Earn XP by completing stages, PvP matches, and tower climbs.</div>
        </div>

        {/* Tier list */}
        <div className="space-y-1">
          {state.rewards.map((r: any) => {
            const freeClaimed = state.claimedTiers.free.includes(r.tier);
            const premiumClaimed = state.claimedTiers.premium.includes(r.tier);
            const tierUnlocked = r.tier <= state.currentTier;
            const canClaimFree = tierUnlocked && !freeClaimed;
            const canClaimPremium = tierUnlocked && !premiumClaimed && state.owned;
            return (
              <div key={r.tier} className={`rounded-lg border p-2 ${r.tier === state.currentTier ? "border-amber-500" : "border-slate-700/50"} ${tierUnlocked ? "bg-slate-900/60" : "bg-slate-950/60 opacity-60"}`}>
                <div className="flex items-center gap-2">
                  <div className="w-10 text-center font-bold text-sm">{r.tier}</div>
                  <div className="flex-1 grid grid-cols-2 gap-2">
                    <RewardCell reward={r.free} claimed={freeClaimed} canClaim={canClaimFree} onClaim={() => claim(r.tier, "free")} track="Free" />
                    <RewardCell reward={r.premium} claimed={premiumClaimed} canClaim={canClaimPremium} onClaim={() => claim(r.tier, "premium")} track="Premium" locked={!state.owned} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function RewardCell({ reward, claimed, canClaim, onClaim, track, locked }: any) {
  const hero = reward.heroId ? HERO_BY_ID[reward.heroId] : null;
  return (
    <button
      onClick={canClaim ? onClaim : undefined}
      disabled={!canClaim}
      className={`rounded-md border p-2 text-left text-[10px] ${claimed ? "opacity-50 bg-slate-800/40 border-slate-700" : canClaim ? "bg-amber-500/10 border-amber-500/50 hover:bg-amber-500/20" : "bg-slate-800/40 border-slate-700"}`}
    >
      <div className="text-[9px] text-slate-400">{track}{locked && " 🔒"}</div>
      {hero ? (
        <div className="flex items-center gap-1 mt-0.5">
          <div className="text-xs font-bold" style={{ color: RARITY_COLORS[hero.rarity] }}>{hero.name}</div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-1 mt-0.5">
          {reward.gold && <span className="text-amber-400">{reward.gold}🪙</span>}
          {reward.essence && <span className="text-emerald-400">{reward.essence}✦</span>}
          {reward.runestones && <span className="text-purple-400">{reward.runestones}◈</span>}
          {reward.gems && <span className="text-pink-400">{reward.gems}💎</span>}
        </div>
      )}
      {claimed && <div className="text-[9px] text-emerald-400 mt-0.5">✓ Claimed</div>}
    </button>
  );
}
