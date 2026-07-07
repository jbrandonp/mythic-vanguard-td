"use client";
import { useGameStore } from "@/lib/store";
import { useEffect, useState } from "react";
import { HERO_BY_ID, RARITY_COLORS, ROLE_LABEL, ELEMENT_LABEL, ELEMENT_COLOR, ELEMENT_ICON, PANtheon_LABEL } from "@/lib/heroes";
import { RUNE_BY_ID, RUNE_POOL, RUNE_CATEGORY_LABEL, RUNE_CATEGORY_COLOR } from "@/lib/runes";
import { BackButton } from "@/components/game/BackButton";
import { HeroPortrait } from "@/components/game/HeroPortrait";

export function HeroDetailScreen() {
  const token = useGameStore((s) => s.token);
  const heroes = useGameStore((s) => s.heroes);
  const refreshPlayer = useGameStore((s) => s.refreshPlayer);
  const showToast = useGameStore((s) => s.showToast);
  const setScreen = useGameStore((s) => s.setScreen);

  const heroInstanceId = (useGameStore.getState() as any).selectedHeroInstanceId as string | null;
  const hero = heroes.find((h) => h.id === heroInstanceId) || null;
  const [playerRunes, setPlayerRunes] = useState<any[]>([]);
  const [showRunePicker, setShowRunePicker] = useState<number | null>(null);

  useEffect(() => {
    if (!token) return;
    fetch("/api/rune/list", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => setPlayerRunes(d.runes || []));
  }, [token]);

  if (!hero) return <div className="flex-1 flex items-center justify-center">Loading...</div>;
  const heroDef = HERO_BY_ID[hero.heroId];
  if (!heroDef) return null;

  const levelUpCost = () => {
    const lvl = hero.level;
    if (lvl < 10) return 5;
    if (lvl < 20) return 10;
    if (lvl < 40) return 20;
    if (lvl < 60) return 40;
    return 80;
  };

  const doLevelUp = async (levels: number) => {
    if (!token || !heroInstanceId) return;
    try {
      const res = await fetch("/api/hero/level", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ heroInstanceId, levels }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`${heroDef.name} leveled up to ${data.newLevel}!`, "success");
        await refreshPlayer();
      } else {
        showToast(data.error || "Level up failed", "error");
      }
    } catch (e: any) {
      showToast(e.message, "error");
    }
  };

  const equipRune = async (runeId: string, slot: number) => {
    if (!token || !heroInstanceId) return;
    try {
      const res = await fetch("/api/hero/rune-equip", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ heroInstanceId, runeId, slot }),
      });
      const data = await res.json();
      if (data.success) {
        showToast("Rune equipped!", "success");
        await refreshPlayer();
        setShowRunePicker(null);
      } else {
        showToast(data.error || "Failed", "error");
      }
    } catch (e: any) {
      showToast(e.message, "error");
    }
  };

  const equippedRunes = (hero.runeSlots || [null, null, null]).map((rid: string | null) => rid ? RUNE_BY_ID[rid] : null);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
        <BackButton to="hero_roster" />

        {/* Hero header */}
        <div className="rounded-2xl border-2 p-5" style={{ borderColor: RARITY_COLORS[heroDef.rarity], background: `linear-gradient(135deg, ${heroDef.color}30, #0f172a 60%)` }}>
          <div className="flex items-start gap-4">
            <div className="h-24 w-24 rounded-xl overflow-hidden flex items-center justify-center" style={{ border: `3px solid ${RARITY_COLORS[heroDef.rarity]}`, background: heroDef.color + "20" }}>
              <HeroPortrait heroId={heroDef.id} name={heroDef.name} color={heroDef.color} size={96} />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold">{heroDef.name}</h1>
                <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: RARITY_COLORS[heroDef.rarity] + "30", color: RARITY_COLORS[heroDef.rarity] }}>
                  {heroDef.rarity.toUpperCase()}
                </span>
              </div>
              <div className="text-xs text-slate-400 mt-1">
                {PANtheon_LABEL[heroDef.pantheon]} · {ROLE_LABEL[heroDef.role]} · {ELEMENT_LABEL[heroDef.element]} {ELEMENT_ICON[heroDef.element]} · Lv {hero.level}
              </div>
              <p className="text-xs text-slate-300 mt-2 italic">"{heroDef.lore}"</p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
          <StatBox label="HP" value={heroDef.hp} color="#34D399" />
          <StatBox label="Damage" value={heroDef.damage} color="#F87171" />
          <StatBox label="Range" value={heroDef.attackRange} color="#60A5FA" />
          <StatBox label="Atk Speed" value={`${heroDef.attackSpeed.toFixed(1)}/s`} color="#FBBF24" />
          <StatBox label="Skill CD" value={`${heroDef.skillCooldown}s`} color="#A78BFA" />
        </div>

        {/* Skill */}
        <div className="rounded-xl bg-slate-900/60 border border-slate-700/50 p-4">
          <h3 className="text-sm font-semibold text-amber-300">{heroDef.skillName}</h3>
          <p className="text-xs text-slate-300 mt-1">{heroDef.skillDesc}</p>
        </div>

        {/* Level up */}
        <div className="rounded-xl bg-slate-900/60 border border-slate-700/50 p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold">Level Up</h3>
            <div className="text-xs text-slate-400">Current: Lv {hero.level}</div>
          </div>
          <div className="flex gap-2 text-xs">
            <button onClick={() => doLevelUp(1)} className="flex-1 min-h-[44px] px-3 py-2 rounded-lg bg-emerald-800 hover:bg-emerald-700 font-semibold transition active:scale-95">
              +1 Level ({levelUpCost()} ✦)
            </button>
            <button onClick={() => doLevelUp(10)} className="flex-1 min-h-[44px] px-3 py-2 rounded-lg bg-emerald-800 hover:bg-emerald-700 font-semibold transition active:scale-95">
              +10 Levels ({levelUpCost() * 10} ✦)
            </button>
          </div>
        </div>

        {/* Ascension (Star Up) */}
        <div className="rounded-xl bg-gradient-to-br from-purple-900/40 to-slate-900 border border-purple-500/30 p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-purple-300">⭐ Ascension (Star Up)</h3>
            <div className="flex gap-0.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <span key={s} className={s <= hero.stars ? "text-amber-400 text-sm" : "text-slate-700 text-sm"}>★</span>
              ))}
            </div>
          </div>
          <p className="text-[11px] text-slate-400 mb-2">
            Ascend your hero to boost stats by 20% per star. Requires duplicate hero shards or gems.
          </p>
          <button
            onClick={() => showToast(hero.stars >= 5 ? "Max stars reached!" : "Ascension requires duplicate heroes from gacha!", hero.stars >= 5 ? "info" : "info")}
            disabled={hero.stars >= 5}
            className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-purple-700 hover:bg-purple-600 text-white text-xs font-bold transition active:scale-95 disabled:opacity-40"
          >
            {hero.stars >= 5 ? "⭐ MAX ASCENDED" : `⭐ Ascend to ${hero.stars + 1}★ (Cost: 500 💎)`}
          </button>
        </div>

        {/* Runes */}
        <div className="rounded-xl bg-slate-900/60 border border-slate-700/50 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold">Rune Slots</h3>
            <button onClick={() => setScreen("runes")} className="text-[10px] text-amber-400 hover:underline">Craft more →</button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((slot) => {
              const r = equippedRunes[slot];
              return (
                <button
                  key={slot}
                  onClick={() => setShowRunePicker(slot)}
                  className={`rounded-lg border-2 p-2 text-left ${r ? "border-amber-500/50" : "border-dashed border-slate-700"}`}
                >
                  {r ? (
                    <>
                      <div className="text-[10px] px-1.5 py-0.5 rounded-full inline-block" style={{ background: RUNE_CATEGORY_COLOR[r.category] + "30", color: RUNE_CATEGORY_COLOR[r.category] }}>
                        {RUNE_CATEGORY_LABEL[r.category]}
                      </div>
                      <div className="text-xs font-semibold mt-1">{r.name}</div>
                      <div className="text-[9px] text-slate-400">{r.description}</div>
                    </>
                  ) : (
                    <div className="text-center text-slate-600 text-xs py-4">+ Equip Rune</div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Rune picker modal */}
        {showRunePicker !== null && (
          <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={() => setShowRunePicker(null)}>
            <div className="bg-slate-900 border-2 border-slate-700 rounded-2xl p-4 max-w-md w-full max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold">Equip Rune to Slot {showRunePicker + 1}</h3>
                <button onClick={() => setShowRunePicker(null)} className="text-slate-400">✕</button>
              </div>
              {playerRunes.length === 0 ? (
                <div className="text-center text-slate-400 py-8 text-sm">
                  No runes owned. Craft runes in the Rune Workshop.
                </div>
              ) : (
                <div className="space-y-2">
                  {playerRunes.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => equipRune(r.id, showRunePicker)}
                      className="w-full text-left rounded-lg border-2 p-2 hover:border-amber-500"
                      style={{ borderColor: r.rarity === "legendary" ? "#F59E0B" : r.rarity === "epic" ? "#A855F7" : r.rarity === "rare" ? "#3B82F6" : "#9CA3AF" }}
                    >
                      <div className="flex items-center justify-between">
                        <div className="text-xs font-bold">{r.name}</div>
                        <div className="text-[9px] px-1.5 py-0.5 rounded-full" style={{ background: RUNE_CATEGORY_COLOR[r.category as keyof typeof RUNE_CATEGORY_COLOR] + "30", color: RUNE_CATEGORY_COLOR[r.category as keyof typeof RUNE_CATEGORY_COLOR] }}>
                          {RUNE_CATEGORY_LABEL[r.category as keyof typeof RUNE_CATEGORY_LABEL]}
                        </div>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{r.description}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatBox({ label, value, color }: any) {
  return (
    <div className="rounded-lg bg-slate-900/60 border border-slate-700/50 p-2 text-center">
      <div className="text-[10px] text-slate-400">{label}</div>
      <div className="text-sm font-bold" style={{ color }}>{value}</div>
    </div>
  );
}
