"use client";
import { useGameStore } from "@/lib/store";

export function Toast() {
  const toast = useGameStore((s) => s.toast);
  if (!toast) return null;
  const color =
    toast.type === "success" ? "border-emerald-500 bg-emerald-950/90"
    : toast.type === "error" ? "border-red-500 bg-red-950/90"
    : "border-amber-500 bg-amber-950/90";
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] pointer-events-none">
      <div className={`px-4 py-2 rounded-lg border-2 ${color} backdrop-blur-md text-sm font-medium shadow-2xl animate-in fade-in slide-in-from-bottom-2`}>
        {toast.message}
      </div>
    </div>
  );
}
