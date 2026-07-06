"use client";
import { useState } from "react";
import { useGameStore } from "@/lib/store";

export function BootScreen() {
  const setAuth = useGameStore((s) => s.setAuth);
  const setScreen = useGameStore((s) => s.setScreen);
  const showToast = useGameStore((s) => s.showToast);
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);

  const login = async () => {
    setLoading(true);
    try {
      // Try to retrieve existing device id from localStorage
      let deviceId = localStorage.getItem("apothica_device_id");
      if (!deviceId) {
        deviceId = "dev_" + Math.random().toString(36).slice(2, 12);
        localStorage.setItem("apothica_device_id", deviceId);
      }
      const res = await fetch("/api/auth/device-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId, username: username || undefined }),
      });
      if (!res.ok) throw new Error("Login failed");
      const data = await res.json();
      setAuth(data.token, data.player, []);
      // Load hero list
      const heroRes = await fetch("/api/player/state", {
        headers: { Authorization: `Bearer ${data.token}` },
      });
      if (heroRes.ok) {
        const heroData = await heroRes.json();
        useGameStore.setState({ heroes: heroData.heroes });
      }
      setScreen("main_menu");
      showToast(`Welcome, ${data.player.username}!`, "success");
    } catch (e: any) {
      showToast(e.message || "Login failed", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
      <div className="max-w-md w-full text-center space-y-8">
        <div className="space-y-2">
          <div className="inline-flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-purple-700 text-4xl font-bold shadow-2xl">
            ⚔
          </div>
          <h1 className="text-4xl font-black tracking-tight bg-gradient-to-r from-amber-300 to-purple-300 bg-clip-text text-transparent">
            Mythic Vanguard TD
          </h1>
          <p className="text-sm text-slate-400">Project Apothica — Warden of Aethermoor</p>
        </div>

        <div className="space-y-3 rounded-2xl bg-slate-900/60 border border-slate-700/60 p-6 text-left">
          <p className="text-sm text-slate-300 leading-relaxed">
            The dimensional rifts have torn Aethermoor apart. Deities from the Eastern Heavens, heroes of
            Olympian Peaks, and the original Neutral Spirits must stand together against the invading tide.
            As the Warden, you alone can command them.
          </p>
          <p className="text-xs text-slate-500">
            Cross-pantheon hero-collection tower defense. No pay-to-win. No grind walls.
          </p>
        </div>

        <div className="space-y-3">
          <input
            type="text"
            placeholder="Warden name (optional)"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            maxLength={20}
            className="w-full px-4 py-3 rounded-xl bg-slate-900/60 border border-slate-700/60 text-sm focus:outline-none focus:border-amber-500/60"
          />
          <button
            onClick={login}
            disabled={loading}
            className="w-full px-4 py-3 rounded-xl bg-gradient-to-r from-amber-600 to-purple-700 text-white font-semibold hover:from-amber-500 hover:to-purple-600 disabled:opacity-50 transition"
          >
            {loading ? "Summoning..." : "Enter Aethermoor"}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-[10px] text-slate-500">
          <div className="rounded-lg bg-slate-900/40 p-2">
            <div className="text-amber-400 font-semibold">30 Heroes</div>
            <div>3 Pantheons</div>
          </div>
          <div className="rounded-lg bg-slate-900/40 p-2">
            <div className="text-purple-400 font-semibold">60 Stages</div>
            <div>8 Chapters</div>
          </div>
          <div className="rounded-lg bg-slate-900/40 p-2">
            <div className="text-emerald-400 font-semibold">2.5% Base</div>
            <div>Pity at 75</div>
          </div>
        </div>
      </div>
    </div>
  );
}
