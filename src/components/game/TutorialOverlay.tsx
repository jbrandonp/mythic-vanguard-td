"use client";
import { useState, useEffect } from "react";
import { useGameStore } from "@/lib/store";
import { sfx } from "@/lib/audio";

interface TutorialStep {
  target: string; // description of what to point at
  title: string;
  desc: string;
  icon: string;
}

const STEPS: TutorialStep[] = [
  {
    target: "daily",
    title: "Daily Login Reward",
    desc: "Claim your free daily reward! Each day gives you heroes and currency. Come back every day for 7 days to get a free Legendary hero!",
    icon: "🎁",
  },
  {
    target: "campaign",
    title: "Start Your Journey",
    desc: "Tap Story Campaign to begin your adventure. Defend against waves of enemies by placing hero towers along the path!",
    icon: "📜",
  },
  {
    target: "summon",
    title: "Summon Heroes",
    desc: "Use gems to pull new heroes! 2.5% Legendary rate with guaranteed Legendary at pull 75. You have 5000 free gems — try a 10-pull!",
    icon: "✨",
  },
  {
    target: "heroes",
    title: "Build Your Squad",
    desc: "Collect and level up heroes across 5 pantheons. Mix tanks, DPS, healers, and supports for the best squad composition!",
    icon: "🛡",
  },
  {
    target: "bottom",
    title: "Quick Navigation",
    desc: "Use the bottom bar to switch between Home, Campaign, Heroes, Summon, and Shop anytime. Tap anywhere to continue!",
    icon: "👇",
  },
];

export function TutorialOverlay() {
  const [step, setStep] = useState(0);
  const [visible, setVisible] = useState(false);
  const setScreen = useGameStore((s) => s.setScreen);

  useEffect(() => {
    // Show tutorial only on first login
    const seen = localStorage.getItem("apothica_tutorial_seen");
    if (!seen) {
      const timer = setTimeout(() => setVisible(true), 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const next = () => {
    sfx.tap();
    if (step < STEPS.length - 1) {
      setStep(step + 1);
    } else {
      setVisible(false);
      localStorage.setItem("apothica_tutorial_seen", "1");
    }
  };

  const skip = () => {
    sfx.tap();
    setVisible(false);
    localStorage.setItem("apothica_tutorial_seen", "1");
  };

  if (!visible) return null;

  const current = STEPS[step];

  return (
    <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-4 pointer-events-auto" onClick={next}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />

      {/* Tutorial card */}
      <div
        className="relative z-10 max-w-sm w-full rounded-2xl bg-gradient-to-br from-slate-900 to-purple-950 border-2 border-amber-500/50 p-5 shadow-2xl animate-in fade-in zoom-in-50 slide-in-from-bottom-8 duration-500"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Icon */}
        <div className="text-center mb-3">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/20 border border-amber-500/40 text-4xl mb-2 animate-pulse">
            {current.icon}
          </div>
        </div>

        {/* Title */}
        <h3 className="text-lg font-bold text-amber-300 text-center mb-2">{current.title}</h3>

        {/* Description */}
        <p className="text-sm text-slate-300 text-center leading-relaxed mb-4">{current.desc}</p>

        {/* Progress dots */}
        <div className="flex justify-center gap-1.5 mb-4">
          {STEPS.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all ${
                i === step ? "w-6 bg-amber-400" : i < step ? "w-1.5 bg-amber-600" : "w-1.5 bg-slate-700"
              }`}
            />
          ))}
        </div>

        {/* Buttons */}
        <div className="flex gap-2">
          <button
            onClick={skip}
            className="flex-1 min-h-[44px] px-4 py-2.5 rounded-lg bg-slate-800 text-slate-400 text-xs font-bold hover:bg-slate-700 transition active:scale-95"
          >
            Skip
          </button>
          <button
            onClick={next}
            className="flex-1 min-h-[44px] px-4 py-2.5 rounded-lg bg-gradient-to-r from-amber-500 to-purple-600 text-white text-sm font-bold hover:from-amber-400 hover:to-purple-500 transition active:scale-95"
          >
            {step < STEPS.length - 1 ? "Next →" : "Got it! ✦"}
          </button>
        </div>

        {/* Step counter */}
        <div className="text-center text-[10px] text-slate-500 mt-2">
          Step {step + 1} of {STEPS.length}
        </div>
      </div>
    </div>
  );
}
