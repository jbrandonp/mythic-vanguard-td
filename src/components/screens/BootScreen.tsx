"use client";
import { useState, useEffect } from "react";
import { useGameStore } from "@/lib/store";

export function BootScreen() {
  const setAuth = useGameStore((s) => s.setAuth);
  const setScreen = useGameStore((s) => s.setScreen);
  const showToast = useGameStore((s) => s.showToast);
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [bootBgOk, setBootBgOk] = useState<boolean | null>(null);

  useEffect(() => {
    const img = new Image();
    img.src = "/ui/boot_bg.png";
    img.onload = () => setBootBgOk(true);
    img.onerror = () => setBootBgOk(false);
  }, []);

  const login = async () => {
    setLoading(true);
    try {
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
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 relative overflow-hidden">
      {/* Background image with fallback gradient */}
      {bootBgOk ? (
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: "url('/ui/boot_bg.png')",
            filter: "brightness(0.4) saturate(1.2)",
          }}
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-purple-950 via-slate-950 to-amber-950" />
      )}
      {/* Vignette overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/60" />

      <div className="max-w-md w-full text-center space-y-6 relative z-10">
        <div className="space-y-2 animate-in fade-in slide-in-from-top-4 duration-700">
          <div className="inline-flex h-24 w-24 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-purple-700 text-5xl font-bold shadow-2xl border-2 border-amber-300/40 animate-pulse">
            ⚔
          </div>
          <h1 className="text-4xl font-black tracking-tight bg-gradient-to-r from-amber-300 via-orange-300 to-purple-300 bg-clip-text text-transparent drop-shadow-lg">
            Mythic Vanguard TD
          </h1>
          <p className="text-sm text-slate-300/90 italic">Project Apothica — Warden of Aethermoor</p>
        </div>

        <div className="space-y-3 rounded-2xl bg-slate-950/70 backdrop-blur-md border border-amber-500/30 p-6 text-left animate-in fade-in slide-in-from-bottom-4 duration-700 delay-150">
          <p className="text-sm text-slate-200 leading-relaxed">
            The dimensional rifts have torn Aethermoor apart. Deities from the Eastern Heavens, heroes of
            Olympian Peaks, and the original Neutral Spirits must stand together against the invading tide.
            As the Warden, you alone can command them.
          </p>
          <p className="text-xs text-slate-400">
            Cross-pantheon hero-collection tower defense. No pay-to-win. No grind walls.
          </p>
        </div>

        <div className="space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300">
          <input
            type="text"
            placeholder="Warden name (optional)"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            maxLength={20}
            onKeyDown={(e) => { if (e.key === "Enter") login(); }}
            className="w-full px-4 py-3 rounded-xl bg-slate-950/70 backdrop-blur-md border border-slate-700/60 text-sm focus:outline-none focus:border-amber-500/60 text-white placeholder:text-slate-500"
          />
          <button
            onClick={login}
            disabled={loading}
            className="w-full px-4 py-3 rounded-xl bg-gradient-to-r from-amber-600 to-purple-700 text-white font-semibold hover:from-amber-500 hover:to-purple-600 disabled:opacity-50 transition shadow-lg hover:shadow-amber-500/20"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="inline-block h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Summoning...
              </span>
            ) : "Enter Aethermoor →"}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-[10px] text-slate-400 animate-in fade-in duration-700 delay-500">
          <div className="rounded-lg bg-slate-950/60 backdrop-blur-sm border border-slate-800 p-2">
            <div className="text-amber-400 font-bold text-xs">31 Heroes</div>
            <div>3 Pantheons</div>
          </div>
          <div className="rounded-lg bg-slate-950/60 backdrop-blur-sm border border-slate-800 p-2">
            <div className="text-purple-400 font-bold text-xs">65 Stages</div>
            <div>8 Chapters + Event</div>
          </div>
          <div className="rounded-lg bg-slate-950/60 backdrop-blur-sm border border-slate-800 p-2">
            <div className="text-emerald-400 font-bold text-xs">2.5% Base</div>
            <div>Pity at 75</div>
          </div>
        </div>
      </div>
    </div>
  );
}
