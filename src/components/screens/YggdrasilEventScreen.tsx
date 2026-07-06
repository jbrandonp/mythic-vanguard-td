"use client";
import { useGameStore } from "@/lib/store";
import { useEffect, useState } from "react";
import { BackButton } from "@/components/game/BackButton";
import { HERO_BY_ID, RARITY_COLORS } from "@/lib/heroes";

export function YggdrasilEventScreen() {
  const token = useGameStore((s) => s.token);
  const player = useGameStore((s) => s.player);
  const setScreen = useGameStore((s) => s.setScreen);
  const setSelectedStageId = useGameStore((s) => s.setSelectedStageId);
  const setBattleMode = useGameStore((s) => s.setBattleMode);
  const refreshPlayer = useGameStore((s) => s.refreshPlayer);
  const showToast = useGameStore((s) => s.showToast);
  const [state, setState] = useState<any>(null);
  const [claiming, setClaiming] = useState<number | null>(null);

  const load = () => {
    if (!token) return;
    fetch("/api/event/yggdrasil/state", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then(setState);
  };
  useEffect(() => { load(); }, [token]);

  if (!state || !player) return <div className="flex-1 flex items-center justify-center">Loading event...</div>;

  const startStage = (stageId: number) => {
    setSelectedStageId(stageId);
    setBattleMode("campaign");
    setScreen("squad");
  };

  const claimTier = async (tier: number) => {
    setClaiming(tier);
    try {
      const res = await fetch("/api/event/yggdrasil/state", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ reward_tier: tier }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Claimed: ${data.label}!`, "success");
        await refreshPlayer();
        load();
      } else {
        showToast(data.error || "Claim failed", "error");
      }
    } finally {
      setClaiming(null);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
        <BackButton />

        {/* Event banner */}
        <div className="rounded-2xl border-2 border-emerald-500/60 p-5 bg-gradient-to-br from-emerald-900/40 via-slate-900 to-teal-900/40">
          <div className="text-[10px] uppercase tracking-widest text-emerald-400">Limited-Time Event</div>
          <h1 className="text-2xl font-black mt-1 bg-gradient-to-r from-emerald-300 to-teal-300 bg-clip-text text-transparent">
            {state.event_name}
          </h1>
          <p className="text-xs text-slate-300 mt-2 leading-relaxed">{state.description}</p>
          <div className="flex items-center gap-3 mt-4">
            <div className="px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40">
              <span className="text-emerald-300 font-bold text-lg">{state.shards}</span>
              <span className="text-[10px] text-slate-400 ml-2">YGGDRASIL SHARDS ◈</span>
            </div>
            <div className="text-[10px] text-slate-400">
              Event ends in ~3 weeks. Collect shards from event stages, exchange for rewards below.
            </div>
          </div>
        </div>

        {/* Event stages */}
        <div>
          <h2 className="text-sm font-semibold text-slate-300 mb-2">Event Stages (5)</h2>
          <div className="space-y-2">
            {state.stages.map((s: any, i: number) => {
              const prevCleared = i === 0 || state.stages[i - 1].cleared;
              return (
                <button
                  key={s.id}
                  onClick={() => prevCleared && startStage(s.id)}
                  disabled={!prevCleared}
                  className={`w-full text-left rounded-xl border-2 p-3 transition ${prevCleared ? "hover:scale-[1.01] border-emerald-500/40 bg-emerald-950/30" : "opacity-50 border-slate-700 bg-slate-900/40"}`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-emerald-400">Rift {s.difficulty > 4 ? "★ FINAL" : `★ ${"★".repeat(s.difficulty - 1)}`}</div>
                      <div className="font-bold text-sm mt-0.5">{s.name}</div>
                      <div className="text-[11px] text-slate-400 mt-1">{s.description}</div>
                    </div>
                    <div className="text-right flex-shrink-0 ml-3">
                      <div className="text-emerald-400 font-bold text-sm">+{s.shard_reward} ◈</div>
                      {s.cleared ? (
                        <div className="text-[10px] text-emerald-300 font-bold mt-1">✓ CLEARED</div>
                      ) : prevCleared ? (
                        <div className="text-[10px] text-amber-400 font-bold mt-1">▶ READY</div>
                      ) : (
                        <div className="text-[10px] text-slate-500 mt-1">🔒</div>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Reward tiers */}
        <div>
          <h2 className="text-sm font-semibold text-slate-300 mb-2">Reward Tiers — Exchange Shards</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {state.reward_tiers.map((t: any) => {
              const reward = t.reward as any;
              const hero = reward.heroId ? HERO_BY_ID[reward.heroId] : null;
              return (
                <div
                  key={t.tier}
                  className={`rounded-xl border-2 p-4 ${t.claimed ? "border-slate-700 opacity-50" : t.affordable ? "border-emerald-500 bg-emerald-950/30" : "border-slate-700"}`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-[10px] uppercase text-emerald-400">Tier {t.tier}</div>
                      <div className="font-bold text-sm mt-0.5">{t.label}</div>
                    </div>
                    <div className="text-emerald-400 font-bold text-sm">{t.cost} ◈</div>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-3 text-xs">
                    {reward.gold && <span className="text-amber-400">{reward.gold}🪙</span>}
                    {reward.essence && <span className="text-emerald-400">{reward.essence}✦</span>}
                    {reward.runestones && <span className="text-purple-400">{reward.runestones}◈</span>}
                    {reward.gems && <span className="text-pink-400">{reward.gems}💎</span>}
                    {hero && (
                      <span className="text-xs font-bold" style={{ color: RARITY_COLORS[hero.rarity] }}>
                        ★ {hero.name} (Legendary Hero)
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => claimTier(t.tier)}
                    disabled={t.claimed || !t.affordable || claiming === t.tier}
                    className={`w-full mt-3 px-3 py-1.5 rounded-lg text-xs font-bold ${t.claimed ? "bg-slate-800 text-slate-500" : t.affordable ? "bg-emerald-600 hover:bg-emerald-500 text-white" : "bg-slate-800 text-slate-500"}`}
                  >
                    {t.claimed ? "✓ Claimed" : t.affordable ? (claiming === t.tier ? "Claiming..." : "Claim Reward") : `Need ${t.cost - (player.yggdrasilShards || 0)} more ◈`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Lore teaser */}
        <div className="rounded-xl bg-slate-900/60 border border-slate-700/50 p-4 text-xs text-slate-400 italic">
          <p className="font-semibold text-emerald-300 not-italic mb-2">Lore: The Yggdrasil Rift</p>
          <p>
            When the dimensional portals first tore Aethermoor apart, scholars believed only the Eastern, Greco-Roman, and Neutral realms had bled through. They were wrong.
            Deep beneath the World Tree's roots, a fourth rift has opened — and with it, the spirits of Norse legend begin to stir. The Valkyries watch. The Jotun awaken. And Nidhogg, the great wyrm, gnaws ever closer to the surface.
          </p>
          <p className="mt-2 text-slate-500">
            This event teases the upcoming Norse Realm expansion. Completing all 5 rift stages and earning 1000 shards will recruit the Spirit Valkyrie — a Legendary hero available only during this event. The full Norse Realm chapter releases in a future Live Ops drop.
          </p>
        </div>
      </div>
    </div>
  );
}
