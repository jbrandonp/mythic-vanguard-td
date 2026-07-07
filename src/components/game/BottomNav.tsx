"use client";

import { useGameStore, Screen } from "@/lib/store";
import { useHaptics } from "@/lib/useHaptics";

interface NavTab {
  id: Screen;
  icon: string;
  label: string;
}

const TABS: NavTab[] = [
  { id: "main_menu", icon: "🏠", label: "Home" },
  { id: "campaign", icon: "📜", label: "Campaign" },
  { id: "hero_roster", icon: "🛡", label: "Heroes" },
  { id: "gacha", icon: "✨", label: "Summon" },
  { id: "shop", icon: "💎", label: "Shop" },
];

export function BottomNav() {
  const screen = useGameStore((s) => s.screen);
  const setScreen = useGameStore((s) => s.setScreen);
  const haptics = useHaptics();

  // Don't show on boot or battle
  if (screen === "boot" || screen === "battle") return null;

  const handleTab = (tab: Screen) => {
    haptics.tap();
    setScreen(tab);
  };

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 bg-slate-950/95 backdrop-blur-lg border-t border-slate-800"
      style={{
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
      }}
    >
      <div className="flex items-center justify-around px-2 py-1 max-w-md mx-auto">
        {TABS.map((tab) => {
          const active = screen === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleTab(tab.id)}
              className={`
                flex flex-col items-center justify-center
                min-w-[56px] min-h-[52px]
                py-1.5 px-2 rounded-xl
                transition-all duration-200
                ${active ? "scale-105" : "scale-100 opacity-60"}
              `}
              style={{
                WebkitTapHighlightColor: "transparent",
                WebkitTouchCallout: "none",
                userSelect: "none",
              }}
            >
              <span className={`text-xl mb-0.5 transition-transform ${active ? "scale-110" : ""}`}>
                {tab.icon}
              </span>
              <span className={`text-[10px] font-bold ${active ? "text-amber-400" : "text-slate-400"}`}>
                {tab.label}
              </span>
              {active && (
                <div className="absolute -top-px h-0.5 w-8 bg-amber-400 rounded-full" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
