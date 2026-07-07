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
  const [menuBgOk, setMenuBgOk] = useState<boolean | null>(null);

  useEffect(() => {
    const img = new Image();
    img.src = "/ui/boot_bg.png";
    img.onload = () => setBootBgOk(true);
    img.onerror = () => setBootBgOk(false);
    const img2 = new Image();
    img2.src = "/ui/menu_bg.png";
    img2.onload = () => setMenuBgOk(true);
    img2.onerror = () => setMenuBgOk(false);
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
      <div
        className="absolute inset-0 bg-cover bg-center transition-opacity duration-1000"
        style={{
          backgroundImage: bootBgOk ? "url('/ui/boot_bg.png')" : "none",
          background: bootBgOk ? undefined : "linear-gradient(135deg, #1a0a2e 0%, #16213e 50%, #0f3460 100%)",
          filter: bootBgOk ? "brightness(0.55) saturate(1.3)" : "none",
          opacity: bootBgOk === false ? 1 : 1,
        }}
      />
      {/* Animated gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-slate-950/60" />
      {/* Floating particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-amber-300/30 animate-pulse"
            style={{
              left: `${(i * 37) % 100}%`,
              top: `${(i * 53) % 100}%`,
              width: `${2 + (i % 4)}px`,
              height: `${2 + (i % 4)}px`,
              animationDelay: `${i * 0.3}s`,
              animationDuration: `${3 + (i % 3)}s`,
            }}
          />
        ))}
      </div>

      <div className="max-w-md w-full text-center space-y-6 relative z-10">
        {/* Logo + title */}
        <div className="space-y-3 animate-in fade-in zoom-in-50 slide-in-from-top-8 duration-1000">
          <div className="inline-flex h-28 w-28 items-center justify-center rounded-3xl bg-gradient-to-br from-amber-500 via-orange-500 to-purple-700 text-6xl font-bold shadow-2xl border-2 border-amber-300/50 relative">
            ⚔
            <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-amber-400/40 to-purple-600/40 blur-xl -z-10 animate-pulse" />
          </div>
          <h1 className="text-5xl font-black tracking-tight">
            <span className="bg-gradient-to-r from-amber-300 via-orange-300 to-purple-300 bg-clip-text text-transparent drop-shadow-2xl">
              MYTHIC
            </span>
            <br />
            <span className="bg-gradient-to-r from-purple-300 via-pink-300 to-amber-300 bg-clip-text text-transparent drop-shadow-2xl">
              VANGUARD TD
            </span>
          </h1>
          <div className="flex items-center justify-center gap-2 text-xs text-slate-300/80">
            <div className="h-px w-12 bg-gradient-to-r from-transparent to-amber-400/50" />
            <span className="italic tracking-widest uppercase">Project Apothica</span>
            <div className="h-px w-12 bg-gradient-to-l from-transparent to-amber-400/50" />
          </div>
        </div>

        {/* Lore card */}
        <div className="space-y-3 rounded-2xl bg-slate-950/80 backdrop-blur-md border border-amber-500/30 p-5 text-left animate-in fade-in slide-in-from-bottom-6 duration-1000 delay-200 shadow-2xl">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-amber-400 text-lg">✦</span>
            <span className="text-xs font-bold text-amber-300 tracking-wider uppercase">The World of Aethermoor</span>
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">
            Dimensional rifts have torn the continent apart. Deities from the <span className="text-amber-300 font-semibold">Eastern Heavens</span>, heroes of <span className="text-sky-300 font-semibold">Olympian Peaks</span>, and the <span className="text-purple-300 font-semibold">Neutral Spirits</span> must stand together against the invading tide.
          </p>
          <p className="text-xs text-slate-400 italic">
            As the Warden, you alone can command them. No pay-to-win. No grind walls.
          </p>
        </div>

        {/* Login */}
        <div className="space-y-3 animate-in fade-in slide-in-from-bottom-6 duration-1000 delay-500">
          <input
            type="text"
            placeholder="Choose your Warden name..."
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            maxLength={20}
            onKeyDown={(e) => { if (e.key === "Enter") login(); }}
            className="w-full px-4 py-3 rounded-xl bg-slate-950/80 backdrop-blur-md border-2 border-slate-700/60 text-sm focus:outline-none focus:border-amber-500/80 text-white placeholder:text-slate-500 transition"
          />
          <button
            onClick={login}
            disabled={loading}
            className="w-full px-4 py-3 rounded-xl bg-gradient-to-r from-amber-600 via-orange-600 to-purple-700 text-white font-bold text-base hover:from-amber-500 hover:via-orange-500 hover:to-purple-600 disabled:opacity-50 transition shadow-xl hover:shadow-amber-500/30 relative overflow-hidden group"
          >
            <span className="relative z-10 flex items-center justify-center gap-2">
              {loading ? (
                <>
                  <span className="inline-block h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Summoning the Vanguard...
                </>
              ) : (
                <>
                  Enter Aethermoor
                  <span className="text-lg">→</span>
                </>
              )}
            </span>
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2 text-center animate-in fade-in duration-1000 delay-700">
          {[
            { icon: "⚔", value: "31", label: "Heroes", color: "text-amber-400" },
            { icon: "📜", value: "65", label: "Stages", color: "text-purple-400" },
            { icon: "✨", value: "2.5%", label: "Legendary", color: "text-emerald-400" },
          ].map((s) => (
            <div key={s.label} className="rounded-xl bg-slate-950/70 backdrop-blur-sm border border-slate-800/80 p-2.5 hover:border-amber-500/30 transition">
              <div className="text-lg mb-0.5">{s.icon}</div>
              <div className={`font-bold text-sm ${s.color}`}>{s.value}</div>
              <div className="text-[10px] text-slate-500 uppercase tracking-wide">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="text-[10px] text-slate-600 pt-2">
          v1.2 · Soft Launch Build · July 2026
        </div>
      </div>
    </div>
  );
}
