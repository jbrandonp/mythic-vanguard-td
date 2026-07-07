"use client";
// Project Apothica — Mythic Vanguard TD
// Single-page game application with screen navigation.

import { useEffect, useState, useCallback } from "react";
import { useGameStore, Screen } from "@/lib/store";
import { BootScreen } from "@/components/screens/BootScreen";
import { MainMenu } from "@/components/screens/MainMenu";
import { CampaignScreen } from "@/components/screens/CampaignScreen";
import { BattleScreen } from "@/components/screens/BattleScreen";
import { HeroRosterScreen } from "@/components/screens/HeroRosterScreen";
import { HeroDetailScreen } from "@/components/screens/HeroDetailScreen";
import { GachaScreen } from "@/components/screens/GachaScreen";
import { RunesScreen } from "@/components/screens/RunesScreen";
import { SquadScreen } from "@/components/screens/SquadScreen";
import { TowerClimbScreen } from "@/components/screens/TowerClimbScreen";
import { PvPScreen } from "@/components/screens/PvPScreen";
import { LeaderboardScreen } from "@/components/screens/LeaderboardScreen";
import { InnerCityScreen } from "@/components/screens/InnerCityScreen";
import { BattlePassScreen } from "@/components/screens/BattlePassScreen";
import { ShopScreen } from "@/components/screens/ShopScreen";
import { SettingsScreen } from "@/components/screens/SettingsScreen";
import { YggdrasilEventScreen } from "@/components/screens/YggdrasilEventScreen";
import { DailyChallengesScreen } from "@/components/screens/DailyChallengesScreen";
import { AchievementsScreen } from "@/components/screens/AchievementsScreen";
import { TerritoryDungeonsScreen } from "@/components/screens/TerritoryDungeonsScreen";
import { GuildScreen } from "@/components/screens/GuildScreen";
import { Toast } from "@/components/game/Toast";
import { TopBar } from "@/components/game/TopBar";
import { BottomNav } from "@/components/game/BottomNav";
import { TutorialOverlay } from "@/components/game/TutorialOverlay";

export default function Page() {
  const screen = useGameStore((s) => s.screen);
  const player = useGameStore((s) => s.player);
  const token = useGameStore((s) => s.token);

  // If no auth, force boot screen
  useEffect(() => {
    if (!token && screen !== "boot") {
      useGameStore.getState().setScreen("boot");
    }
  }, [token, screen]);

  // Show bottom nav on these screens
  const showBottomNav = !["boot", "battle"].includes(screen);

  // Show top bar on these screens
  const showTopBar = !["boot", "battle"].includes(screen);

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-950 via-purple-950 to-slate-900 text-slate-100">
      {showTopBar && <TopBar />}
      <main className={`flex-1 flex flex-col ${showBottomNav ? "pb-16" : ""}`}>
        {screen === "boot" && <BootScreen />}
        {screen === "main_menu" && <MainMenu />}
        {screen === "campaign" && <CampaignScreen />}
        {screen === "battle" && <BattleScreen />}
        {screen === "hero_roster" && <HeroRosterScreen />}
        {screen === "hero_detail" && <HeroDetailScreen />}
        {screen === "gacha" && <GachaScreen />}
        {screen === "runes" && <RunesScreen />}
        {screen === "squad" && <SquadScreen />}
        {screen === "tower_climb" && <TowerClimbScreen />}
        {screen === "pvp" && <PvPScreen />}
        {screen === "leaderboard" && <LeaderboardScreen />}
        {screen === "inner_city" && <InnerCityScreen />}
        {screen === "battle_pass" && <BattlePassScreen />}
        {screen === "shop" && <ShopScreen />}
        {screen === "settings" && <SettingsScreen />}
        {screen === "yggdrasil_event" && <YggdrasilEventScreen />}
        {screen === "daily_challenges" && <DailyChallengesScreen />}
        {screen === "achievements" && <AchievementsScreen />}
        {screen === "territory_dungeons" && <TerritoryDungeonsScreen />}
        {screen === "guild" && <GuildScreen />}
      </main>
      {showBottomNav && <BottomNav />}
      <Toast />
      <TutorialOverlay />
    </div>
  );
}
