"use client";
import { useState, useEffect } from "react";
import { useGameStore } from "@/lib/store";
import { sfx } from "@/lib/audio";

const SETTINGS_KEY = "apothica_settings";

interface GameSettings {
  sound: boolean;
  haptics: boolean;
  music: boolean;
  language: string;
  autoBattle: boolean;
  quality: "low" | "medium" | "high";
}

const DEFAULT_SETTINGS: GameSettings = {
  sound: true,
  haptics: true,
  music: true,
  language: "en",
  autoBattle: false,
  quality: "high",
};

export function useSettings() {
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (saved) {
      try {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(saved) });
      } catch {}
    }
  }, []);

  const update = (key: keyof GameSettings, value: any) => {
    const next = { ...settings, [key]: value };
    setSettings(next);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    if (key === "sound" && value) sfx.tap();
  };

  return { settings, update };
}

export function SettingsScreen() {
  const setScreen = useGameStore((s) => s.setScreen);
  const logout = useGameStore((s) => s.logout);
  const showToast = useGameStore((s) => s.showToast);
  const { settings, update } = useSettings();
  const [confirmWipe, setConfirmWipe] = useState(false);

  const wipeAccount = () => {
    logout();
    localStorage.removeItem("apothica_device_id");
    localStorage.removeItem("apothica-store");
    localStorage.removeItem("apothica_tutorial_seen");
    localStorage.removeItem(SETTINGS_KEY);
    setScreen("boot");
    showToast("Account wiped (local session cleared).", "info");
  };

  return (
    <div className="flex-1 overflow-y-auto relative">
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950 to-slate-900" />
      <div className="relative z-10 max-w-2xl mx-auto px-4 py-6 space-y-4">
        <button onClick={() => setScreen("main_menu")} className="text-xs text-slate-400 hover:text-slate-200 transition mb-3">
          ← Back to Menu
        </button>
        <h1 className="text-2xl font-black">Settings</h1>

        {/* Audio */}
        <div className="rounded-2xl bg-slate-900/60 border border-slate-700/50 p-4 space-y-3">
          <h2 className="text-sm font-bold text-amber-300">🔊 Audio</h2>
          <ToggleRow
            label="Sound Effects"
            desc="Tower attacks, enemy deaths, UI taps"
            value={settings.sound}
            onChange={(v) => update("sound", v)}
          />
          <ToggleRow
            label="Haptic Feedback"
            desc="Vibration on button taps (mobile only)"
            value={settings.haptics}
            onChange={(v) => update("haptics", v)}
          />
          {settings.sound && (
            <div className="pt-2">
              <button
                onClick={() => { sfx.victory(); showToast("Test sound played!", "success"); }}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold transition active:scale-95 min-h-[44px]"
              >
                🔊 Test Sound
              </button>
            </div>
          )}
        </div>

        {/* Gameplay */}
        <div className="rounded-2xl bg-slate-900/60 border border-slate-700/50 p-4 space-y-3">
          <h2 className="text-sm font-bold text-amber-300">🎮 Gameplay</h2>
          <ToggleRow
            label="Auto-Battle (replayed stages)"
            desc="Automatically play stages you've already cleared"
            value={settings.autoBattle}
            onChange={(v) => update("autoBattle", v)}
          />
          <div className="pt-1">
            <div className="text-xs text-slate-400 mb-1.5">Graphics Quality</div>
            <div className="flex gap-1">
              {(["low", "medium", "high"] as const).map((q) => (
                <button
                  key={q}
                  onClick={() => update("quality", q)}
                  className={`flex-1 min-h-[44px] px-3 py-2 rounded-lg text-xs font-bold capitalize transition active:scale-95 ${
                    settings.quality === q ? "bg-amber-500 text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Language */}
        <div className="rounded-2xl bg-slate-900/60 border border-slate-700/50 p-4 space-y-3">
          <h2 className="text-sm font-bold text-amber-300">🌐 Language</h2>
          <div className="flex gap-1 flex-wrap">
            {[
              ["en", "🇬🇧 English"],
              ["zh", "🇨🇳 中文"],
              ["ja", "🇯🇵 日本語"],
              ["ko", "🇰🇷 한국어"],
              ["fr", "🇫🇷 Français"],
              ["de", "🇩🇪 Deutsch"],
              ["es", "🇪🇸 Español"],
              ["pt", "🇧🇷 Português"],
            ].map(([code, label]) => (
              <button
                key={code}
                onClick={() => update("language", code)}
                className={`px-3 py-2 rounded-lg text-xs font-bold transition active:scale-95 min-h-[44px] ${
                  settings.language === code ? "bg-amber-500 text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="text-[10px] text-slate-500">Language selection is a demo — full localization is planned for post-launch.</p>
        </div>

        {/* Account */}
        <div className="rounded-2xl bg-slate-900/60 border border-slate-700/50 p-4 space-y-3">
          <h2 className="text-sm font-bold text-amber-300">👤 Account</h2>
          <p className="text-xs text-slate-400">
            Your account is bound to your device ID stored in localStorage. Cloud save and cross-device sync are planned for production.
          </p>
          {confirmWipe ? (
            <div className="flex gap-2">
              <button onClick={wipeAccount} className="flex-1 min-h-[44px] px-3 py-2 rounded-lg bg-red-600 text-white text-sm font-bold">
                Confirm Wipe
              </button>
              <button onClick={() => setConfirmWipe(false)} className="flex-1 min-h-[44px] px-3 py-2 rounded-lg bg-slate-700 text-sm">
                Cancel
              </button>
            </div>
          ) : (
            <button onClick={() => setConfirmWipe(true)} className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-red-900/60 border border-red-700/50 text-red-300 text-sm hover:bg-red-800/60 transition active:scale-95">
              Wipe Local Account
            </button>
          )}
        </div>

        {/* About */}
        <div className="rounded-2xl bg-slate-900/60 border border-slate-700/50 p-4 text-xs text-slate-400 space-y-1">
          <h2 className="text-sm font-bold text-amber-300 mb-2">ℹ️ About</h2>
          <p className="font-semibold text-slate-300">Mythic Vanguard TD — Project Apothica</p>
          <p>Version 1.4 · Soft Launch Build</p>
          <p>51 Heroes · 5 Pantheons · 65+ Stages</p>
          <p className="mt-2 text-[10px]">A mythological hero-collection tower defense game. No ads. No pay-to-win. Server-authoritative.</p>
        </div>
      </div>
    </div>
  );
}

function ToggleRow({ label, desc, value, onChange }: { label: string; desc: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between py-1">
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold">{label}</div>
        <div className="text-[10px] text-slate-500">{desc}</div>
      </div>
      <button
        onClick={() => onChange(!value)}
        className={`relative w-14 h-8 rounded-full transition-colors flex-shrink-0 ml-3 ${
          value ? "bg-emerald-500" : "bg-slate-700"
        }`}
      >
        <div
          className={`absolute top-1 h-6 w-6 rounded-full bg-white transition-transform ${
            value ? "translate-x-7" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}
