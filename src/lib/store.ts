// Project Apothica — Client-side game state (Zustand)
// Single source of truth for: current screen, player data, selected squad, etc.

"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type Screen =
  | "boot"
  | "main_menu"
  | "campaign"
  | "battle"
  | "hero_roster"
  | "hero_detail"
  | "gacha"
  | "runes"
  | "squad"
  | "tower_climb"
  | "pvp"
  | "leaderboard"
  | "inner_city"
  | "battle_pass"
  | "shop"
  | "settings"
  | "yggdrasil_event"
  | "guild"
  | "daily_challenges"
  | "achievements"
  | "territory_dungeons";

export interface PlayerState {
  id: string;
  username: string;
  level: number;
  xp: number;
  gold: number;
  essenceShards: number;
  runestones: number;
  gems: number;
  yggdrasilShards: number;
  campaignStage: number;
  towerClimbFloor: number;
  rankedRating: number;
  pvpWins: number;
  pvpLosses: number;
  sevenDayLogin: number;
  battlePassOwned: boolean;
  battlePassXp: number;
  pityCounterLegendary: number;
  pityCounterEpic: number;
  totalPulls: number;
}

export interface OwnedHero {
  id: string; // instance id
  heroId: string; // template id
  level: number;
  xp: number;
  stars: number;
  runeSlots: (string | null)[];
}

interface GameStore {
  // Auth
  token: string | null;
  player: PlayerState | null;
  heroes: OwnedHero[];
  setAuth: (token: string, player: PlayerState, heroes: OwnedHero[]) => void;
  logout: () => void;

  // Navigation
  screen: Screen;
  setScreen: (s: Screen) => void;

  // Battle context
  selectedStageId: number | null;
  selectedSquadHeroIds: string[]; // 5 hero template ids
  setSelectedStageId: (id: number | null) => void;
  setSelectedSquad: (heroIds: string[]) => void;
  battleMode: "campaign" | "tower";
  setBattleMode: (m: "campaign" | "tower") => void;

  // Toast notifications
  toast: { id: number; message: string; type: "info" | "success" | "error" } | null;
  showToast: (message: string, type?: "info" | "success" | "error") => void;

  // Refresh player state
  refreshPlayer: () => Promise<void>;
  refreshHeroes: () => Promise<void>;
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      token: null,
      player: null,
      heroes: [],
      setAuth: (token, player, heroes) => set({ token, player, heroes }),
      logout: () => set({ token: null, player: null, heroes: [], screen: "boot" }),

      screen: "boot",
      setScreen: (s) => set({ screen: s }),

      selectedStageId: null,
      selectedSquadHeroIds: [],
      setSelectedStageId: (id) => set({ selectedStageId: id }),
      setSelectedSquad: (heroIds) => set({ selectedSquadHeroIds: heroIds }),
      battleMode: "campaign",
      setBattleMode: (m) => set({ battleMode: m }),

      toast: null,
      showToast: (message, type = "info") => {
        const id = Date.now();
        set({ toast: { id, message, type } });
        setTimeout(() => {
          const cur = get().toast;
          if (cur && cur.id === id) set({ toast: null });
        }, 3500);
      },

      refreshPlayer: async () => {
        const token = get().token;
        if (!token) return;
        try {
          const res = await fetch("/api/player/state", {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const data = await res.json();
            set({ player: data.player, heroes: data.heroes });
          }
        } catch (e) {
          console.error("refreshPlayer error", e);
        }
      },
      refreshHeroes: async () => {
        // same as refreshPlayer for now
        await get().refreshPlayer();
      },
    }),
    {
      name: "apothica-store",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ token: s.token, player: s.player, heroes: s.heroes, selectedSquadHeroIds: s.selectedSquadHeroIds }),
    },
  ),
);
