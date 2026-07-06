"use client";
/* eslint-disable react-hooks/refs */
import { useGameStore } from "@/lib/store";
import { useEffect, useRef, useState, useCallback } from "react";
import { getStage, ENEMY_TYPES } from "@/lib/campaign";
import { buildTowerClimbStage } from "@/lib/modes";
import { HERO_BY_ID } from "@/lib/heroes";
import { RUNE_BY_ID } from "@/lib/runes";
import {
  BattleState,
  BattleTower,
  createBattle,
  placeTower,
  upgradeTower,
  sellTower,
  triggerSkill,
  updateBattle,
  computeRuneMods,
  BattleHeroInstance,
  fetchBalanceOverrides,
} from "@/lib/battle-engine";

const CANVAS_W = 1000;
const CANVAS_H = 600;

// Module-level draw function (no closure state — uses refs passed in)
function drawScene(
  canvas: HTMLCanvasElement | null,
  state: BattleState | null,
  selectedSlotIndex: number | null,
  selectedTower: number | null,
) {
  if (!canvas || !state) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Background (gradient based on realm)
  const realmGrad = state.stage.realm === "eastern_heavens"
    ? ["#3d2914", "#1a0e08"]
    : state.stage.realm === "olympian_peaks"
    ? ["#0f3460", "#08203c"]
    : ["#2d1b3d", "#1a0f25"];
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  grad.addColorStop(0, realmGrad[0]);
  grad.addColorStop(1, realmGrad[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Draw path
  const path = state.stage.path.map((p) => ({ x: p.x * CANVAS_W, y: p.y * CANVAS_H }));
  ctx.lineWidth = 30;
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.beginPath();
  ctx.moveTo(path[0].x, path[0].y);
  for (const p of path.slice(1)) ctx.lineTo(p.x, p.y);
  ctx.stroke();

  // Draw path center line
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255,255,255,0.25)";
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(path[0].x, path[0].y);
  for (const p of path.slice(1)) ctx.lineTo(p.x, p.y);
  ctx.stroke();
  ctx.setLineDash([]);

  // Draw slots
  state.stage.slots.forEach((slot, idx) => {
    const x = slot.x * CANVAS_W;
    const y = slot.y * CANVAS_H;
    const occupied = state.occupiedSlots.has(idx);
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fillStyle = occupied ? "rgba(0,0,0,0)" : "rgba(255,255,255,0.06)";
    ctx.fill();
    ctx.strokeStyle = selectedSlotIndex === idx ? "#FBBF24" : "rgba(255,255,255,0.25)";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (!occupied) {
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      ctx.font = "20px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("+", x, y + 7);
    }
  });

  // Draw towers
  for (const t of state.towers) {
    const x = t.x * CANVAS_W;
    const y = t.y * CANVAS_H;
    // range circle (if selected)
    if (selectedTower === t.id) {
      const rangeR = (t.attackRange / 700) * CANVAS_W;
      ctx.beginPath();
      ctx.arc(x, y, rangeR, 0, Math.PI * 2);
      ctx.fillStyle = t.heroDef.color + "15";
      ctx.fill();
      ctx.strokeStyle = t.heroDef.color + "60";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    // tower body
    ctx.beginPath();
    ctx.arc(x, y, 18, 0, Math.PI * 2);
    ctx.fillStyle = t.heroDef.color;
    ctx.fill();
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 2;
    ctx.stroke();

    // letter
    ctx.fillStyle = "#fff";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(t.heroDef.name.slice(0, 2), x, y + 4);

    // HP bar
    const hpPct = (t.hp + t.shield) / (t.maxHp + t.shield);
    ctx.fillStyle = "#000";
    ctx.fillRect(x - 20, y - 28, 40, 5);
    ctx.fillStyle = hpPct > 0.5 ? "#34D399" : hpPct > 0.25 ? "#FBBF24" : "#EF4444";
    ctx.fillRect(x - 20, y - 28, 40 * Math.max(0, hpPct), 5);

    // skill ready indicator
    if (state.elapsed >= t.skillReadyAt) {
      ctx.beginPath();
      ctx.arc(x + 15, y - 18, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#FBBF24";
      ctx.fill();
    }

    // level badge
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(x - 18, y + 14, 16, 10);
    ctx.fillStyle = "#fff";
    ctx.font = "9px sans-serif";
    ctx.fillText(`L${t.level}`, x - 10, y + 22);
  }

  // Draw enemies
  for (const e of state.enemies) {
    const x = e.x * CANVAS_W;
    const y = e.y * CANVAS_H;
    ctx.beginPath();
    ctx.arc(x, y, e.size, 0, Math.PI * 2);
    ctx.fillStyle = e.color;
    ctx.fill();
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // hp bar
    const hpPct = e.hp / e.maxHp;
    ctx.fillStyle = "#000";
    ctx.fillRect(x - e.size, y - e.size - 6, e.size * 2, 3);
    ctx.fillStyle = hpPct > 0.5 ? "#EF4444" : "#F59E0B";
    ctx.fillRect(x - e.size, y - e.size - 6, e.size * 2 * Math.max(0, hpPct), 3);

    // status effects
    if (e.stunned) {
      ctx.fillStyle = "#FBBF24";
      ctx.font = "10px sans-serif";
      ctx.fillText("★", x, y - e.size - 10);
    } else if (e.slowPct > 0) {
      ctx.fillStyle = "#60A5FA";
      ctx.font = "10px sans-serif";
      ctx.fillText("❄", x, y - e.size - 10);
    }
    if (state.elapsed < e.burnUntil) {
      ctx.fillStyle = "#F87171";
      ctx.font = "10px sans-serif";
      ctx.fillText("🔥", x + e.size, y - e.size - 5);
    }
  }

  // Draw projectiles
  for (const p of state.projectiles) {
    const x = p.x * CANVAS_W;
    const y = p.y * CANVAS_H;
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
  }
}

export function BattleScreen() {
  const player = useGameStore((s) => s.player);
  const heroes = useGameStore((s) => s.heroes);
  const selectedStageId = useGameStore((s) => s.selectedStageId);
  const selectedSquadHeroIds = useGameStore((s) => s.selectedSquadHeroIds);
  const battleMode = useGameStore((s) => s.battleMode);
  const setScreen = useGameStore((s) => s.setScreen);
  const refreshPlayer = useGameStore((s) => s.refreshPlayer);
  const showToast = useGameStore((s) => s.showToast);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<BattleState | null>(null);
  const [, forceRender] = useState(0);
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number | null>(null);
  const [selectedTower, setSelectedTower] = useState<number | null>(null);
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [result, setResult] = useState<"won" | "lost" | null>(null);
  const [rewardGiven, setRewardGiven] = useState(false);

  // Build battle state once
  useEffect(() => {
    if (!player || !selectedSquadHeroIds.length) {
      setScreen("main_menu");
      return;
    }
    let stage;
    if (battleMode === "campaign" && selectedStageId) {
      stage = getStage(selectedStageId)!;
    } else if (battleMode === "tower") {
      stage = buildTowerClimbStage(player.towerClimbFloor + 1);
    } else {
      setScreen("main_menu");
      return;
    }

    // Convert selectedSquadHeroIds (template ids) -> BattleHeroInstance
    const squad: BattleHeroInstance[] = selectedSquadHeroIds.map((hid) => {
      const heroDef = HERO_BY_ID[hid];
      const owned = heroes.find((h) => h.heroId === hid);
      const runes = (owned?.runeSlots || [null, null, null])
        .filter(Boolean)
        .map((rid: any) => RUNE_BY_ID[rid])
        .filter(Boolean);
      return { heroDef, level: owned?.level || 1, runes };
    });

    // Fetch Live Ops balance overrides before creating battle state
    fetchBalanceOverrides().then(() => {
      stateRef.current = createBattle(stage, squad);
      forceRender((n) => n + 1);
    });
  }, []);

  // Game loop
  useEffect(() => {
    let lastTime = performance.now();
    let rafId: number;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000) * speed;
      lastTime = now;
      if (stateRef.current && !paused && !result) {
        updateBattle(stateRef.current, dt);
        // Check victory/defeat
        if (stateRef.current.victory) setResult("won");
        else if (stateRef.current.gameOver) setResult("lost");
      }
      drawScene(canvasRef.current, stateRef.current, selectedSlotIndex, selectedTower);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [speed, paused, result, selectedSlotIndex, selectedTower]);

  // Handle canvas click
  const onCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !stateRef.current) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const y = ((e.clientY - rect.top) / rect.height) * CANVAS_H;

    const state = stateRef.current;

    // Check tower click first
    for (const t of state.towers) {
      const tx = t.x * CANVAS_W;
      const ty = t.y * CANVAS_H;
      if (Math.hypot(tx - x, ty - y) < 22) {
        setSelectedTower(t.id);
        setSelectedSlotIndex(null);
        return;
      }
    }

    // Check slot click
    for (let i = 0; i < state.stage.slots.length; i++) {
      if (state.occupiedSlots.has(i)) continue;
      const s = state.stage.slots[i];
      const sx = s.x * CANVAS_W;
      const sy = s.y * CANVAS_H;
      if (Math.hypot(sx - x, sy - y) < 28) {
        setSelectedSlotIndex(i);
        setSelectedTower(null);
        return;
      }
    }
    setSelectedSlotIndex(null);
    setSelectedTower(null);
  };

  // Deploy hero to selected slot
  const deployHero = (heroTemplateId: string) => {
    if (!stateRef.current || selectedSlotIndex === null) return;
    const heroDef = HERO_BY_ID[heroTemplateId];
    if (!heroDef) return;
    const owned = heroes.find((h) => h.heroId === heroTemplateId);
    if (!owned) {
      showToast("Hero not owned", "error");
      return;
    }
    const runes = (owned.runeSlots || [])
      .filter(Boolean)
      .map((rid: any) => RUNE_BY_ID[rid])
      .filter(Boolean);
    const ok = placeTower(stateRef.current, { heroDef, level: owned.level, runes }, selectedSlotIndex);
    if (ok) {
      showToast(`${heroDef.name} deployed!`, "success");
      setSelectedSlotIndex(null);
      forceRender((n) => n + 1);
    } else {
      showToast("Insufficient gold to deploy", "error");
    }
  };

  // Use skill of selected tower
  const useSkill = () => {
    if (!stateRef.current || selectedTower === null) return;
    const ok = triggerSkill(stateRef.current, selectedTower);
    if (!ok) showToast("Skill on cooldown", "info");
  };

  // Upgrade selected tower
  const doUpgrade = () => {
    if (!stateRef.current || selectedTower === null) return;
    const ok = upgradeTower(stateRef.current, selectedTower);
    if (ok) {
      showToast("Tower upgraded!", "success");
      forceRender((n) => n + 1);
    } else {
      showToast("Not enough gold", "error");
    }
  };

  // Sell selected tower
  const doSell = () => {
    if (!stateRef.current || selectedTower === null) return;
    sellTower(stateRef.current, selectedTower);
    setSelectedTower(null);
    forceRender((n) => n + 1);
  };

  // Submit battle result
  useEffect(() => {
    if (!result || rewardGiven || !stateRef.current || !player) return;
    const state = stateRef.current;
    const submit = async () => {
      const token = useGameStore.getState().token;
      if (!token) return;
      try {
        if (result === "won") {
          if (battleMode === "campaign" && selectedStageId) {
            const res = await fetch("/api/campaign/complete", {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
              body: JSON.stringify({ stageId: selectedStageId }),
            });
            const data = await res.json();
            if (data.success) {
              showToast(`Victory! +${data.rewards.gold} gold, +${data.rewards.essence} essence`, "success");
            }
          } else if (battleMode === "tower") {
            const floor = player.towerClimbFloor + 1;
            const res = await fetch("/api/tower/complete", {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
              body: JSON.stringify({ floor }),
            });
            const data = await res.json();
            if (data.success) {
              showToast(`Floor ${floor} cleared! +${data.rewards.gold} gold`, "success");
            }
          }
        } else {
          showToast("Defeat... Your Warden's light flickers.", "error");
        }
        await refreshPlayer();
        setRewardGiven(true);
      } catch (e: any) {
        showToast(e.message || "Reward claim failed", "error");
      }
    };
    submit();
  }, [result, rewardGiven, battleMode, selectedStageId, player]);

  if (!player) return null;
  const state = stateRef.current;
  if (!state) return <div className="flex-1 flex items-center justify-center">Loading battle...</div>;

  const selectedTowerObj = state.towers.find((t) => t.id === selectedTower);
  const availableHeroes = selectedSquadHeroIds.filter((hid) => {
    // Can deploy if hero not already on field
    return !state.towers.some((t) => t.heroDef.id === hid);
  });

  return (
    <div className="flex-1 flex flex-col">
      {/* Battle HUD top */}
      <div className="flex items-center justify-between px-4 py-2 bg-slate-950/80 border-b border-slate-800 text-sm">
        <div className="flex items-center gap-3">
          <button onClick={() => setScreen(battleMode === "campaign" ? "campaign" : "tower_climb")} className="text-xs text-slate-400 hover:text-slate-200">← Quit</button>
          <span className="font-bold">{state.stage.name}</span>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="text-amber-400 font-bold">🪙 {Math.floor(state.gold)}</span>
          <span className="text-emerald-400 font-bold">✦ {Math.floor(state.essence)}</span>
          <span className="text-red-400 font-bold">♥ {state.lives}/{state.maxLives}</span>
          <span className="text-slate-400">Wave {Math.min(state.waveIndex + 1, state.stage.waves.length)}/{state.stage.waves.length}</span>
          <span className="text-slate-400">Kills: {state.enemiesKilled}</span>
          <span className="text-slate-400">{state.elapsed.toFixed(1)}s</span>
          <button onClick={() => setPaused(!paused)} className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700">
            {paused ? "▶" : "❚❚"}
          </button>
          <button onClick={() => setSpeed(speed === 1 ? 2 : speed === 2 ? 3 : 1)} className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700">
            {speed}×
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div className="flex-1 relative bg-black flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onClick={onCanvasClick}
          className="max-w-full max-h-full"
          style={{ aspectRatio: `${CANVAS_W}/${CANVAS_H}`, cursor: "pointer" }}
        />

        {/* Bottom deploy panel */}
        {selectedSlotIndex !== null && (
          <div className="absolute bottom-0 left-0 right-0 bg-slate-950/95 border-t border-slate-700 p-3">
            <div className="max-w-4xl mx-auto">
              <div className="text-xs text-slate-400 mb-2">Select a hero to deploy to Slot {selectedSlotIndex + 1}:</div>
              <div className="flex gap-2 overflow-x-auto">
                {availableHeroes.map((hid) => {
                  const hero = HERO_BY_ID[hid];
                  if (!hero) return null;
                  const rarityCost = hero.rarity === "legendary" ? 250 : hero.rarity === "epic" ? 150 : hero.rarity === "rare" ? 100 : 60;
                  const canAfford = state.gold >= rarityCost;
                  return (
                    <button
                      key={hid}
                      onClick={() => deployHero(hid)}
                      disabled={!canAfford}
                      className={`flex-shrink-0 w-32 rounded-lg border-2 p-2 text-left ${canAfford ? "hover:scale-105" : "opacity-40"}`}
                      style={{ borderColor: hero.color }}
                    >
                      <div className="text-xs font-bold truncate">{hero.name}</div>
                      <div className="text-[10px] text-slate-400">{hero.element} · {hero.role}</div>
                      <div className="text-[10px] text-amber-400 mt-1">Cost: {rarityCost}🪙</div>
                    </button>
                  );
                })}
                {availableHeroes.length === 0 && (
                  <div className="text-xs text-slate-400 py-4">All squad heroes are deployed!</div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Selected tower panel */}
        {selectedTowerObj && (
          <div className="absolute bottom-0 left-0 right-0 bg-slate-950/95 border-t border-slate-700 p-3">
            <div className="max-w-4xl mx-auto flex items-center gap-4">
              <div className="flex-shrink-0">
                <div className="h-14 w-14 rounded-lg flex items-center justify-center text-lg font-bold" style={{ background: selectedTowerObj.heroDef.color + "30", color: selectedTowerObj.heroDef.color, border: `2px solid ${selectedTowerObj.heroDef.color}` }}>
                  {selectedTowerObj.heroDef.name.slice(0, 2)}
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-bold">{selectedTowerObj.heroDef.name} <span className="text-xs text-slate-400">Lv {selectedTowerObj.level}</span></div>
                <div className="text-xs text-slate-300 truncate">{selectedTowerObj.heroDef.skillName}: {selectedTowerObj.heroDef.skillDesc}</div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  DMG {selectedTowerObj.damage} · RNG {selectedTowerObj.attackRange} · SPD {selectedTowerObj.attackSpeed.toFixed(1)}/s · HP {Math.floor(selectedTowerObj.hp)}/{selectedTowerObj.maxHp}
                  {selectedTowerObj.shield > 0 && ` · Shield ${Math.floor(selectedTowerObj.shield)}`}
                </div>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <button
                  onClick={useSkill}
                  disabled={state.elapsed < selectedTowerObj.skillReadyAt}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${state.elapsed >= selectedTowerObj.skillReadyAt ? "bg-amber-500 text-slate-950 hover:bg-amber-400" : "bg-slate-800 text-slate-500"}`}
                >
                  {state.elapsed >= selectedTowerObj.skillReadyAt ? "⚡ SKILL" : `${(selectedTowerObj.skillReadyAt - state.elapsed).toFixed(1)}s`}
                </button>
                <button onClick={doUpgrade} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-700 hover:bg-emerald-600">⬆ Upgrade ({100 + selectedTowerObj.level * 50}🪙)</button>
                <button onClick={doSell} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-red-900/60 hover:bg-red-800">Sell</button>
              </div>
            </div>
          </div>
        )}

        {/* Result overlay */}
        {result && (
          <div className="absolute inset-0 bg-black/80 flex items-center justify-center">
            <div className="bg-slate-900 border-2 border-amber-500/60 rounded-2xl p-6 sm:p-8 max-w-sm w-full mx-4 text-center">
              {result === "won" ? (
                <>
                  <div className="text-5xl mb-3">🏆</div>
                  <h2 className="text-2xl font-bold text-amber-300">Victory!</h2>
                  <p className="text-sm text-slate-300 mt-2">
                    Enemies slain: {state.enemiesKilled} · Gold earned: {state.totalGoldEarned}
                  </p>
                  <p className="text-xs text-slate-500 mt-2">Rewards have been credited to your account.</p>
                  <button
                    onClick={() => setScreen(battleMode === "campaign" ? "campaign" : "tower_climb")}
                    className="mt-4 px-6 py-2 rounded-lg bg-amber-500 text-slate-950 font-bold hover:bg-amber-400"
                  >
                    Continue
                  </button>
                </>
              ) : (
                <>
                  <div className="text-5xl mb-3">💀</div>
                  <h2 className="text-2xl font-bold text-red-400">Defeat</h2>
                  <p className="text-sm text-slate-300 mt-2">The invaders broke through your defenses.</p>
                  <p className="text-xs text-slate-500 mt-2">Try a different squad composition or upgrade your heroes.</p>
                  <button
                    onClick={() => setScreen(battleMode === "campaign" ? "campaign" : "tower_climb")}
                    className="mt-4 px-6 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 font-bold"
                  >
                    Retreat
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
