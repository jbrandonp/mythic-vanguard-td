"use client";
import { useGameStore } from "@/lib/store";
import { useState } from "react";

export function SettingsScreen() {
  const setScreen = useGameStore((s) => s.setScreen);
  const logout = useGameStore((s) => s.logout);
  const showToast = useGameStore((s) => s.showToast);
  const [confirmWipe, setConfirmWipe] = useState(false);

  const wipeAccount = async () => {
    const token = useGameStore.getState().token;
    if (!token) return;
    // Just logout locally for now; in production this would call /api/admin/wipe
    logout();
    localStorage.removeItem("apothica_device_id");
    localStorage.removeItem("apothica-store");
    setScreen("boot");
    showToast("Account wiped (local session cleared).", "info");
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        <BackButton />
        <h1 className="text-2xl font-bold">Settings</h1>

        <div className="space-y-3 rounded-xl bg-slate-900/60 border border-slate-700/50 p-4">
          <h2 className="text-sm font-semibold text-slate-300">Game</h2>
          <div className="flex items-center justify-between text-sm">
            <span>Music Volume</span>
            <input type="range" min={0} max={100} defaultValue={70} className="w-32" />
          </div>
          <div className="flex items-center justify-between text-sm">
            <span>SFX Volume</span>
            <input type="range" min={0} max={100} defaultValue={85} className="w-32" />
          </div>
          <div className="flex items-center justify-between text-sm">
            <span>Auto-battle (when unlocked)</span>
            <input type="checkbox" />
          </div>
        </div>

        <div className="space-y-3 rounded-xl bg-slate-900/60 border border-slate-700/50 p-4">
          <h2 className="text-sm font-semibold text-slate-300">Account</h2>
          <p className="text-xs text-slate-400">
            This is a soft-launch build. Your account is bound to your device ID stored in localStorage.
            Switching devices requires a fresh login (no cloud save in this demo).
          </p>
          {confirmWipe ? (
            <div className="flex gap-2">
              <button onClick={wipeAccount} className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-sm font-semibold">Confirm Wipe</button>
              <button onClick={() => setConfirmWipe(false)} className="px-3 py-1.5 rounded-lg bg-slate-700 text-sm">Cancel</button>
            </div>
          ) : (
            <button onClick={() => setConfirmWipe(true)} className="px-3 py-1.5 rounded-lg bg-red-900/60 border border-red-700/50 text-red-300 text-sm hover:bg-red-800/60">Wipe Local Account</button>
          )}
        </div>

        <div className="space-y-3 rounded-xl bg-slate-900/60 border border-slate-700/50 p-4 text-xs text-slate-400">
          <h2 className="text-sm font-semibold text-slate-300">About</h2>
          <p>Project Apothica — Mythic Vanguard TD</p>
          <p>Version 1.0 (Soft Launch Build) · July 2026</p>
          <p>A mythological hero-collection tower defense game. Server-authoritative gacha + currency. No ads. No pay-to-win.</p>
        </div>
      </div>
    </div>
  );
}

function BackButton() {
  const setScreen = useGameStore((s) => s.setScreen);
  return (
    <button onClick={() => setScreen("main_menu")} className="text-xs text-slate-400 hover:text-slate-200 transition">
      ← Back to Menu
    </button>
  );
}
