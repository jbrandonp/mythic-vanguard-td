"use client";
import { useGameStore } from "@/lib/store";

export function BackButton({ to = "main_menu" as any }: { to?: any }) {
  const setScreen = useGameStore((s) => s.setScreen);
  return (
    <button onClick={() => setScreen(to)} className="text-xs text-slate-400 hover:text-slate-200 transition mb-3">
      ← Back
    </button>
  );
}
