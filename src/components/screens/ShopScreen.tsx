"use client";
import { useGameStore } from "@/lib/store";
import { useEffect, useState } from "react";
import { BackButton } from "@/components/game/BackButton";

export function ShopScreen() {
  const token = useGameStore((s) => s.token);
  const player = useGameStore((s) => s.player);
  const refreshPlayer = useGameStore((s) => s.refreshPlayer);
  const showToast = useGameStore((s) => s.showToast);
  const [products, setProducts] = useState<any[]>([]);
  const [purchasing, setPurchasing] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/iap/list").then((r) => r.json()).then((d) => setProducts(d.products || []));
  }, []);

  if (!player) return null;

  const purchase = async (productId: string) => {
    setPurchasing(productId);
    try {
      const res = await fetch("/api/iap/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ productId }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`${data.product.label} purchased! +${data.gemsGranted} 💎`, "success");
        await refreshPlayer();
      } else {
        showToast(data.error || "Purchase failed", "error");
      }
    } finally {
      setPurchasing(null);
    }
  };

  const tierColor: Record<string, string> = {
    small: "from-slate-700 to-slate-800 border-slate-500/50",
    mid: "from-blue-700 to-purple-800 border-blue-500/50",
    whale: "from-amber-700 to-pink-800 border-amber-500/50",
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
        <BackButton />
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Shop</h1>
          <div className="text-pink-400 font-bold text-sm">💎 {player.gems} gems</div>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-pink-900/40 to-slate-900 border border-pink-700/40 p-4">
          <h3 className="font-bold mb-2">💎 Gem Packs</h3>
          <p className="text-xs text-slate-400 mb-3">
            Gems are used for hero summons (gacha) and unlocking the battle pass premium track. Pricing follows industry-standard tiers.
            <span className="text-emerald-400 font-semibold"> No pay-to-win — gems cannot purchase hero power or stat advantages.</span>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {products.map((p) => (
              <div key={p.id} className={`rounded-xl border-2 p-3 bg-gradient-to-br ${tierColor[p.tier]}`}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-bold text-sm">{p.label}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{p.description}</div>
                  </div>
                  <div className="text-2xl">💎</div>
                </div>
                <div className="flex items-center justify-between mt-3">
                  <div>
                    <span className="text-lg font-bold text-pink-400">{p.gems}</span>
                    {p.bonusGems > 0 && <span className="text-[10px] text-emerald-400 ml-1">+{p.bonusGems} bonus</span>}
                  </div>
                  <button
                    onClick={() => purchase(p.id)}
                    disabled={purchasing === p.id}
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold text-xs"
                  >
                    {purchasing === p.id ? "..." : `$${p.priceUsd}`}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-slate-900/60 border border-slate-700/50 p-4">
          <h3 className="font-bold mb-2">🛡 Battle Pass — Season 1</h3>
          <p className="text-xs text-slate-400 mb-2">Premium track unlocks gem rewards + exclusive heroes at tiers 10, 20, 30, 40, 50.</p>
          <button
            onClick={() => useGameStore.getState().setScreen("battle_pass")}
            className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs"
          >
            View Battle Pass →
          </button>
        </div>

        <div className="rounded-2xl bg-slate-900/60 border border-slate-700/50 p-4">
          <h3 className="font-bold mb-2">🎁 Convenience (Future)</h3>
          <p className="text-xs text-slate-400">
            Per the design philosophy: <strong className="text-emerald-400">no ads</strong>, <strong className="text-emerald-400">no pay-to-win</strong>, <strong className="text-emerald-400">no dual-gear grind</strong>.
            Future convenience items (auto-battle unlocks, inventory expansion, extra loadout slots) will be added post-launch — all capped so a dedicated F2P player earns equivalent within ~1 week.
          </p>
        </div>

        <div className="rounded-2xl bg-slate-900/60 border border-slate-700/50 p-4">
          <h3 className="font-bold mb-2">🔒 What's NOT for Sale</h3>
          <ul className="text-xs text-slate-400 space-y-1 list-disc pl-4">
            <li>Hero power-leveling (no "instant Lv80" packs)</li>
            <li>Stat advantages</li>
            <li>Dual-gear grind tracks</li>
            <li>Ads of any kind (not even optional rewarded video)</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
