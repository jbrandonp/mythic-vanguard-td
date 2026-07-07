"use client";
/* eslint-disable react-hooks/refs */
import { useGameStore } from "@/lib/store";
import { useEffect, useRef, useState, useCallback } from "react";
import { sfx, initAudio } from "@/lib/audio";
import { useHaptics } from "@/lib/useHaptics";
import { getStage, ENEMY_TYPES } from "@/lib/campaign";
import { buildTowerClimbStage } from "@/lib/modes";
import { HERO_BY_ID, RARITY_COLORS } from "@/lib/heroes";
import { RUNE_BY_ID } from "@/lib/runes";
import { HeroPortrait as BattleHeroPortrait } from "@/components/game/HeroPortrait";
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

// Preload hero portrait images + realm backgrounds
const heroImageCache: Record<string, HTMLImageElement> = {};
const realmImageCache: Record<string, HTMLImageElement> = {};

function getHeroImage(heroId: string): HTMLImageElement | null {
  if (heroImageCache[heroId]) {
    return heroImageCache[heroId].complete && heroImageCache[heroId].naturalWidth > 0 ? heroImageCache[heroId] : null;
  }
  if (typeof window === "undefined") return null;
  const img = new Image();
  img.src = `/heroes/${heroId}.png`;
  heroImageCache[heroId] = img;
  return null;
}

function getRealmImage(realm: string): HTMLImageElement | null {
  const key = realm === "neutral_zones" ? "neutral_zones" : realm;
  if (realmImageCache[key]) {
    return realmImageCache[key].complete && realmImageCache[key].naturalWidth > 0 ? realmImageCache[key] : null;
  }
  if (typeof window === "undefined") return null;
  const img = new Image();
  img.src = `/realms/${key}.png`;
  realmImageCache[key] = img;
  return null;
}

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

  // === Screen shake offset ===
  let shakeX = 0, shakeY = 0;
  if (state.shakeIntensity > 0 && state.shakeTimer > 0) {
    shakeX = (Math.random() - 0.5) * state.shakeIntensity;
    shakeY = (Math.random() - 0.5) * state.shakeIntensity;
  }
  ctx.save();
  ctx.translate(shakeX, shakeY);

  // Background — try realm image first, fall back to gradient
  const realmImg = getRealmImage(state.stage.realm);
  if (realmImg) {
    // Draw realm background image cover-fit
    const imgRatio = realmImg.naturalWidth / realmImg.naturalHeight;
    const canvasRatio = CANVAS_W / CANVAS_H;
    let dw, dh, dx, dy;
    if (imgRatio > canvasRatio) {
      dh = CANVAS_H;
      dw = dh * imgRatio;
      dx = (CANVAS_W - dw) / 2;
      dy = 0;
    } else {
      dw = CANVAS_W;
      dh = dw / imgRatio;
      dx = 0;
      dy = (CANVAS_H - dh) / 2;
    }
    ctx.drawImage(realmImg, dx - 20, dy - 20, dw + 40, dh + 40);
    // Darken overlay for readability
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  } else {
    // Gradient fallback
    const realmGrad = state.stage.realm === "eastern_heavens"
      ? ["#3d2914", "#1a0e08"]
      : state.stage.realm === "olympian_peaks"
      ? ["#0f3460", "#08203c"]
      : ["#2d1b3d", "#1a0f25"];
    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    grad.addColorStop(0, realmGrad[0]);
    grad.addColorStop(1, realmGrad[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(-50, -50, CANVAS_W + 100, CANVAS_H + 100);
  }

  // Last stand red vignette
  if (state.lastStandActive) {
    const vGrad = ctx.createRadialGradient(CANVAS_W/2, CANVAS_H/2, CANVAS_W/3, CANVAS_W/2, CANVAS_H/2, CANVAS_W/1.5);
    vGrad.addColorStop(0, "rgba(239,68,68,0)");
    vGrad.addColorStop(1, "rgba(239,68,68,0.25)");
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }

  // Slow-mo blue tint
  if (state.slowMoTimer > 0) {
    ctx.fillStyle = "rgba(96,165,250,0.12)";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }

  // Draw path with glow
  const path = state.stage.path.map((p) => ({ x: p.x * CANVAS_W, y: p.y * CANVAS_H }));
  // Outer glow
  ctx.lineWidth = 36;
  ctx.strokeStyle = "rgba(255,255,255,0.04)";
  ctx.beginPath();
  ctx.moveTo(path[0].x, path[0].y);
  for (const p of path.slice(1)) ctx.lineTo(p.x, p.y);
  ctx.stroke();
  // Main path
  ctx.lineWidth = 30;
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.beginPath();
  ctx.moveTo(path[0].x, path[0].y);
  for (const p of path.slice(1)) ctx.lineTo(p.x, p.y);
  ctx.stroke();
  // Path center line — animated dashes
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255,255,255,0.3)";
  ctx.setLineDash([8, 6]);
  ctx.lineDashOffset = -state.elapsed * 30;
  ctx.beginPath();
  ctx.moveTo(path[0].x, path[0].y);
  for (const p of path.slice(1)) ctx.lineTo(p.x, p.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineDashOffset = 0;

  // Spawn portal at path start
  const start = path[0];
  const portalPulse = Math.sin(state.elapsed * 4) * 0.3 + 0.7;
  ctx.beginPath();
  ctx.arc(start.x, start.y, 18 * portalPulse, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(239,68,68,${0.3 * portalPulse})`;
  ctx.fill();
  ctx.strokeStyle = `rgba(239,68,68,${0.6 * portalPulse})`;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Exit portal at path end
  const end = path[path.length - 1];
  ctx.beginPath();
  ctx.arc(end.x, end.y, 18, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(34,197,94,0.15)";
  ctx.fill();
  ctx.strokeStyle = "rgba(34,197,94,0.4)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Draw slots with pulsing animation when empty
  state.stage.slots.forEach((slot, idx) => {
    const x = slot.x * CANVAS_W;
    const y = slot.y * CANVAS_H;
    const occupied = state.occupiedSlots.has(idx);
    if (occupied) return;
    const pulse = Math.sin(state.elapsed * 3 + idx) * 0.15 + 0.85;
    ctx.beginPath();
    ctx.arc(x, y, 22 * pulse, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,255,255,${0.04 * pulse})`;
    ctx.fill();
    ctx.strokeStyle = selectedSlotIndex === idx ? "#FBBF24" : `rgba(255,255,255,${0.25 * pulse})`;
    ctx.lineWidth = selectedSlotIndex === idx ? 3 : 2;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = selectedSlotIndex === idx ? "#FBBF24" : "rgba(255,255,255,0.4)";
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("+", x, y + 7);
  });

  // === Draw towers with hero portraits + rarity borders ===
  const elementSymbols: Record<string, string> = { frost: "❄", fire: "🔥", lightning: "⚡", elemental: "✦" };
  const rarityColors: Record<string, string> = {
    common: "#9CA3AF", rare: "#3B82F6", epic: "#A855F7", legendary: "#F59E0B",
  };
  for (const t of state.towers) {
    const x = t.x * CANVAS_W;
    const y = t.y * CANVAS_H;
    const rarityColor = rarityColors[t.heroDef.rarity] || "#9CA3AF";
    // range circle (if selected)
    if (selectedTower === t.id) {
      const rangeR = (t.attackRange / 700) * CANVAS_W;
      ctx.beginPath();
      ctx.arc(x, y, rangeR, 0, Math.PI * 2);
      ctx.fillStyle = t.heroDef.color + "15";
      ctx.fill();
      ctx.strokeStyle = t.heroDef.color + "80";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Tower base shadow
    ctx.beginPath();
    ctx.ellipse(x, y + 22, 20, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fill();

    // Tower body — try hero portrait image, fall back to gradient circle
    const heroImg = getHeroImage(t.heroDef.id);
    const towerRadius = 22;
    if (heroImg) {
      // Draw portrait in circle with rarity border
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, towerRadius, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      // Cover-fit the portrait
      const imgRatio = heroImg.naturalWidth / heroImg.naturalHeight;
      let dw, dh;
      if (imgRatio > 1) {
        dh = towerRadius * 2;
        dw = dh * imgRatio;
      } else {
        dw = towerRadius * 2;
        dh = dw / imgRatio;
      }
      ctx.drawImage(heroImg, x - dw / 2, y - dh / 2, dw, dh);
      ctx.restore();
      // Rarity border
      ctx.beginPath();
      ctx.arc(x, y, towerRadius, 0, Math.PI * 2);
      ctx.strokeStyle = rarityColor;
      ctx.lineWidth = 3;
      ctx.stroke();
      // Inner glow ring
      ctx.beginPath();
      ctx.arc(x, y, towerRadius - 1, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,255,255,0.3)";
      ctx.lineWidth = 1;
      ctx.stroke();
    } else {
      // Gradient fallback
      const tGrad = ctx.createRadialGradient(x - 4, y - 4, 2, x, y, 20);
      tGrad.addColorStop(0, t.heroDef.color);
      tGrad.addColorStop(1, shadeColor(t.heroDef.color, -40));
      ctx.beginPath();
      ctx.arc(x, y, towerRadius, 0, Math.PI * 2);
      ctx.fillStyle = tGrad;
      ctx.fill();
      ctx.strokeStyle = rarityColor;
      ctx.lineWidth = 3;
      ctx.stroke();
      // Element icon as fallback
      ctx.fillStyle = "#fff";
      ctx.font = "bold 16px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(elementSymbols[t.heroDef.element] || "?", x, y + 5);
    }

    // Element badge (small circle bottom-right)
    ctx.beginPath();
    ctx.arc(x + 16, y + 14, 8, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.85)";
    ctx.fill();
    ctx.strokeStyle = t.heroDef.color;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(elementSymbols[t.heroDef.element] || "?", x + 16, y + 17);

    // Skill ready — glowing ring + icon
    if (state.elapsed >= t.skillReadyAt) {
      const skillPulse = Math.sin(state.elapsed * 6) * 0.3 + 0.7;
      ctx.beginPath();
      ctx.arc(x, y, towerRadius + 4, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(251,191,36,${skillPulse})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // floating skill icon
      ctx.fillStyle = `rgba(251,191,36,${skillPulse})`;
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("⚡", x + 20, y - 18);
    }

    // HP bar with shield indicator
    const hpPct = (t.hp + t.shield) / (t.maxHp + t.shield);
    ctx.fillStyle = "rgba(0,0,0,0.8)";
    ctx.fillRect(x - 22, y - 32, 44, 5);
    ctx.fillStyle = hpPct > 0.5 ? "#34D399" : hpPct > 0.25 ? "#FBBF24" : "#EF4444";
    ctx.fillRect(x - 22, y - 32, 44 * Math.max(0, hpPct), 5);
    if (t.shield > 0) {
      ctx.fillStyle = "#60A5FA";
      ctx.fillRect(x - 22, y - 32, 44 * Math.min(1, t.shield / (t.maxHp + t.shield)), 2);
    }

    // Level badge
    ctx.fillStyle = "rgba(0,0,0,0.85)";
    ctx.fillRect(x - 22, y + 18, 18, 11);
    ctx.fillStyle = "#FBBF24";
    ctx.font = "bold 9px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`L${t.level}`, x - 13, y + 26);

    // Buff indicators
    if (state.elapsed < t.damageBuffUntil) {
      ctx.fillStyle = "#EF4444";
      ctx.font = "11px sans-serif";
      ctx.fillText("▲", x - 22, y - 18);
    }
    if (state.elapsed < t.speedBuffUntil) {
      ctx.fillStyle = "#60A5FA";
      ctx.font = "11px sans-serif";
      ctx.fillText("»", x + 22, y - 18);
    }
  }

  // === Draw enemies with distinct shapes per type ===
  // Shape per enemy type for instant visual recognition
  const enemyShapes: Record<string, "circle" | "hexagon" | "triangle" | "square" | "diamond" | "pentagon" | "star"> = {
    grunt: "hexagon",
    runner: "triangle",
    brute: "square",
    shaman: "diamond",
    healer: "circle",
    flying: "pentagon",
    einherjar: "hexagon",
    frost_jotun: "square",
    raven_spirit: "triangle",
    surtrling: "diamond",
    boss_eastern: "star",
    boss_olympian: "star",
    boss_neutral: "star",
    boss_norse: "star",
  };

  for (const e of state.enemies) {
    const x = e.x * CANVAS_W;
    const y = e.y * CANVAS_H;
    const isBoss = e.type.startsWith("boss_");
    const shape = enemyShapes[e.type] || "circle";

    // Shadow
    ctx.beginPath();
    ctx.ellipse(x, y + e.size * 0.7, e.size * 0.9, e.size * 0.3, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.fill();

    // Enemy body — gradient
    const eGrad = ctx.createRadialGradient(x - e.size*0.3, y - e.size*0.3, 1, x, y, e.size);
    eGrad.addColorStop(0, shadeColor(e.color, 30));
    eGrad.addColorStop(1, e.color);

    // Draw shape
    ctx.beginPath();
    if (shape === "circle") {
      ctx.arc(x, y, e.size, 0, Math.PI * 2);
    } else if (shape === "hexagon") {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        const px = x + Math.cos(a) * e.size;
        const py = y + Math.sin(a) * e.size;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (shape === "triangle") {
      ctx.moveTo(x, y - e.size);
      ctx.lineTo(x + e.size * 0.866, y + e.size * 0.5);
      ctx.lineTo(x - e.size * 0.866, y + e.size * 0.5);
      ctx.closePath();
    } else if (shape === "square") {
      ctx.rect(x - e.size * 0.85, y - e.size * 0.85, e.size * 1.7, e.size * 1.7);
    } else if (shape === "diamond") {
      ctx.moveTo(x, y - e.size);
      ctx.lineTo(x + e.size, y);
      ctx.lineTo(x, y + e.size);
      ctx.lineTo(x - e.size, y);
      ctx.closePath();
    } else if (shape === "pentagon") {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        const px = x + Math.cos(a) * e.size;
        const py = y + Math.sin(a) * e.size;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (shape === "star") {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 === 0 ? e.size : e.size * 0.5;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }
    ctx.fillStyle = eGrad;
    ctx.fill();
    ctx.strokeStyle = isBoss ? "#FBBF24" : "#000";
    ctx.lineWidth = isBoss ? 3 : 1.5;
    ctx.stroke();

    // Enemy type letter for clarity
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = `bold ${Math.floor(e.size * 0.7)}px sans-serif`;
    ctx.textAlign = "center";
    const typeLetter = e.type === "grunt" ? "G" : e.type === "runner" ? "R" : e.type === "brute" ? "B" : e.type === "shaman" ? "S" : e.type === "healer" ? "H" : e.type === "flying" ? "W" : e.type === "einherjar" ? "E" : e.type === "frost_jotun" ? "J" : e.type === "raven_spirit" ? "V" : e.type === "surtrling" ? "U" : e.type.startsWith("boss") ? "☠" : "?";
    ctx.fillText(typeLetter, x, y + e.size * 0.25);

    // Boss aura
    if (isBoss) {
      const auraPulse = Math.sin(state.elapsed * 3) * 0.2 + 0.3;
      ctx.beginPath();
      ctx.arc(x, y, e.size + 8, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(251,191,36,${auraPulse})`;
      ctx.lineWidth = 2;
      ctx.stroke();
      // Boss name above
      ctx.fillStyle = `rgba(251,191,36,${auraPulse + 0.3})`;
      ctx.font = "bold 11px sans-serif";
      ctx.fillText(ENEMY_TYPES[e.type]?.name || "BOSS", x, y - e.size - 14);
    }

    // HP bar
    const hpPct = e.hp / e.maxHp;
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(x - e.size, y - e.size - 8, e.size * 2, isBoss ? 5 : 3);
    ctx.fillStyle = hpPct > 0.5 ? "#EF4444" : hpPct > 0.25 ? "#F59E0B" : "#DC2626";
    ctx.fillRect(x - e.size, y - e.size - 8, e.size * 2 * Math.max(0, hpPct), isBoss ? 5 : 3);

    // Status effect icons
    if (e.stunned) {
      ctx.fillStyle = "#FBBF24";
      ctx.font = "12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("✦", x, y - e.size - 12);
    } else if (e.slowPct > 0) {
      ctx.fillStyle = "#60A5FA";
      ctx.font = "11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("❄", x, y - e.size - 12);
    }
    if (state.elapsed < e.burnUntil) {
      ctx.fillStyle = "#F87171";
      ctx.font = "10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("•", x + e.size * 0.6, y - e.size * 0.6);
    }

    // Last stand slow indicator
    if (state.lastStandActive) {
      ctx.fillStyle = "#EF4444";
      ctx.font = "9px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("!", x, y + 3);
    }
  }

  // === Draw projectiles with trails ===
  for (const p of state.projectiles) {
    // Trail
    if (p.trail && p.trail.length > 1) {
      ctx.beginPath();
      ctx.moveTo(p.trail[0].x * CANVAS_W, p.trail[0].y * CANVAS_H);
      for (const t of p.trail.slice(1)) {
        ctx.lineTo(t.x * CANVAS_W, t.y * CANVAS_H);
      }
      ctx.lineTo(p.x * CANVAS_W, p.y * CANVAS_H);
      ctx.strokeStyle = p.color + "60";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    // Projectile head with glow
    const x = p.x * CANVAS_W;
    const y = p.y * CANVAS_H;
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
    // glow
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);
    ctx.fillStyle = p.color + "40";
    ctx.fill();
  }

  // === Draw particles ===
  for (const p of state.particles) {
    const x = p.x * CANVAS_W;
    const y = p.y * CANVAS_H;
    const alpha = Math.max(0, p.life);
    if (p.type === "ring") {
      const expandSize = p.size * (1.5 - p.life);
      ctx.beginPath();
      ctx.arc(x, y, expandSize, 0, Math.PI * 2);
      ctx.strokeStyle = p.color + Math.floor(alpha * 200).toString(16).padStart(2, "0");
      ctx.lineWidth = 3 * alpha;
      ctx.stroke();
    } else if (p.type === "lightning") {
      ctx.fillStyle = p.color + Math.floor(alpha * 255).toString(16).padStart(2, "0");
      ctx.beginPath();
      ctx.arc(x, y, p.size, 0, Math.PI * 2);
      ctx.fill();
      // lightning glow
      ctx.beginPath();
      ctx.arc(x, y, p.size * 2, 0, Math.PI * 2);
      ctx.fillStyle = p.color + Math.floor(alpha * 80).toString(16).padStart(2, "0");
      ctx.fill();
    } else {
      // spark / shard / smoke
      ctx.fillStyle = p.color + Math.floor(alpha * 255).toString(16).padStart(2, "0");
      ctx.beginPath();
      ctx.arc(x, y, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // === Draw floating texts ===
  for (const ft of state.floatingTexts) {
    const x = ft.x * CANVAS_W;
    const y = ft.y * CANVAS_H;
    const alpha = Math.max(0, ft.life);
    const fontSize = ft.isCrit ? ft.size * (1 + (1 - alpha) * 0.5) : ft.size;
    ctx.font = `bold ${fontSize}px sans-serif`;
    ctx.textAlign = "center";
    // shadow
    ctx.fillStyle = `rgba(0,0,0,${alpha * 0.8})`;
    ctx.fillText(ft.text, x + 1, y + 1);
    // main
    ctx.fillStyle = ft.color + Math.floor(alpha * 255).toString(16).padStart(2, "0");
    ctx.fillText(ft.text, x, y);
  }

  ctx.restore();

  // === Boss intro overlay ===
  if (state.bossIntroActive) {
    const introAlpha = Math.min(1, state.bossIntroTimer / 2.5);
    ctx.fillStyle = `rgba(0,0,0,${0.6 * introAlpha})`;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = `rgba(239,68,68,${introAlpha})`;
    ctx.font = "bold 36px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚠ BOSS APPROACHES ⚠", CANVAS_W / 2, CANVAS_H / 2 - 20);
    ctx.fillStyle = `rgba(251,191,36,${introAlpha})`;
    ctx.font = "bold 28px sans-serif";
    ctx.fillText(state.bossIntroName, CANVAS_W / 2, CANVAS_H / 2 + 20);
  }

  // === Combo counter (top-right) ===
  if (state.combo >= 3) {
    const comboAlpha = Math.min(1, state.comboTimer / 3);
    const comboScale = 1 + Math.min(0.5, state.combo * 0.02);
    ctx.save();
    ctx.translate(CANVAS_W - 100, 60);
    ctx.scale(comboScale, comboScale);
    ctx.font = "bold 32px sans-serif";
    ctx.textAlign = "right";
    ctx.fillStyle = `rgba(251,191,36,${comboAlpha})`;
    ctx.fillText(`${state.combo}`, 0, 0);
    ctx.font = "bold 12px sans-serif";
    ctx.fillStyle = `rgba(255,255,255,${comboAlpha})`;
    ctx.fillText("COMBO", 0, 16);
    // combo timer bar
    ctx.fillStyle = `rgba(255,255,255,${comboAlpha * 0.3})`;
    ctx.fillRect(-60, 22, 60, 3);
    ctx.fillStyle = `rgba(251,191,36,${comboAlpha})`;
    ctx.fillRect(-60, 22, 60 * (state.comboTimer / 3), 3);
    ctx.restore();
  }

  // === Last stand banner ===
  if (state.lastStandActive) {
    const lsPulse = Math.sin(state.elapsed * 8) * 0.3 + 0.7;
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = `rgba(239,68,68,${lsPulse})`;
    ctx.fillText("LAST STAND!", CANVAS_W / 2, 40);
    ctx.font = "10px sans-serif";
    ctx.fillStyle = `rgba(255,255,255,${lsPulse * 0.7})`;
    ctx.fillText("Enemies slowed 30% — hold the line!", CANVAS_W / 2, 56);
  }
}

// Helper: shade a hex color
function shadeColor(hex: string, percent: number): string {
  const num = parseInt(hex.replace("#", ""), 16);
  const r = Math.max(0, Math.min(255, (num >> 16) + percent));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + percent));
  const b = Math.max(0, Math.min(255, (num & 0xff) + percent));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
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
  const [speed, setSpeed] = useState(2); // Default 2x for snappier sessions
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
        const prevKills = stateRef.current.enemiesKilled;
        const prevCombo = stateRef.current.combo;
        updateBattle(stateRef.current, dt);
        // Play SFX on enemy kill
        if (stateRef.current.enemiesKilled > prevKills) {
          sfx.enemyDeath();
          if (stateRef.current.combo > prevCombo && stateRef.current.combo % 5 === 0) {
            sfx.combo(stateRef.current.combo / 5);
          }
        }
        // Check victory/defeat
        if (stateRef.current.victory) {
          setResult("won");
          sfx.victory();
        } else if (stateRef.current.gameOver) {
          setResult("lost");
          sfx.defeat();
        }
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
      sfx.towerPlaced();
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
    else sfx.skill();
  };

  // Upgrade selected tower
  const doUpgrade = () => {
    if (!stateRef.current || selectedTower === null) return;
    const ok = upgradeTower(stateRef.current, selectedTower);
    if (ok) {
      showToast("Tower upgraded!", "success");
      sfx.coin();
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
          <span className={`font-bold ${state.lastStandActive ? "text-red-400 animate-pulse" : "text-red-400"}`}>♥ {state.lives}/{state.maxLives}</span>
          {state.combo >= 3 && (
            <span className="text-amber-400 font-bold animate-pulse">{state.combo}x COMBO</span>
          )}
          <span className="text-slate-400">Wave {Math.min(state.waveIndex + 1, state.stage.waves.length)}/{state.stage.waves.length}</span>
          {/* Wave preview — show incoming enemies */}
          {state.stage.waves[state.waveIndex] && state.waveSpawnQueue.length > 0 && (
            <div className="hidden md:flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800/60 border border-slate-700/50">
              <span className="text-[9px] text-slate-500">NEXT:</span>
              {state.stage.waves[state.waveIndex].enemies.slice(0, 4).map((eg, i) => {
                const def = ENEMY_TYPES[eg.type];
                return def ? (
                  <span key={i} className="text-[9px]" style={{ color: def.color }}>
                    {def.name.slice(0, 3)}×{eg.count}
                  </span>
                ) : null;
              })}
            </div>
          )}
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
                      style={{ borderColor: RARITY_COLORS[hero.rarity] }}
                    >
                      <div className="h-12 w-12 mx-auto rounded-md overflow-hidden border-2 mb-1" style={{ borderColor: RARITY_COLORS[hero.rarity] }}>
                        <BattleHeroPortrait heroId={hero.id} name={hero.name} color={hero.color} />
                      </div>
                      <div className="text-xs font-bold truncate text-center">{hero.name}</div>
                      <div className="text-[10px] text-slate-400 text-center">{hero.element} · {hero.role}</div>
                      <div className="text-[10px] text-amber-400 mt-1 text-center">Cost: {rarityCost}🪙</div>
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
                <div className="h-14 w-14 rounded-lg overflow-hidden flex items-center justify-center" style={{ border: `2px solid ${RARITY_COLORS[selectedTowerObj.heroDef.rarity]}`, background: selectedTowerObj.heroDef.color + "20" }}>
                  <BattleHeroPortrait heroId={selectedTowerObj.heroDef.id} name={selectedTowerObj.heroDef.name} color={selectedTowerObj.heroDef.color} />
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
                <VictoryScreen
                  stars={state.stars}
                  kills={state.enemiesKilled}
                  maxCombo={state.maxCombo}
                  goldEarned={state.totalGoldEarned}
                  lives={state.lives}
                  maxLives={state.maxLives}
                  onContinue={() => setScreen(battleMode === "campaign" ? "campaign" : "tower_climb")}
                />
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

// Victory screen with animated reward sequence
function VictoryScreen({ stars, kills, maxCombo, goldEarned, lives, maxLives, onContinue }: {
  stars: number;
  kills: number;
  maxCombo: number;
  goldEarned: number;
  lives: number;
  maxLives: number;
  onContinue: () => void;
}) {
  const [phase, setPhase] = useState(0); // 0=stars, 1=stats, 2=reward, 3=button
  const [showStars, setShowStars] = useState(0);

  // Animate phases
  useEffect(() => {
    const timers: number[] = [];
    // Phase 0: show stars one by one
    for (let i = 1; i <= stars; i++) {
      timers.push(window.setTimeout(() => setShowStars(i), 300 * i));
    }
    timers.push(window.setTimeout(() => setPhase(1), 300 * stars + 500));
    timers.push(window.setTimeout(() => setPhase(2), 300 * stars + 1200));
    timers.push(window.setTimeout(() => setPhase(3), 300 * stars + 2000));
    return () => timers.forEach(t => clearTimeout(t));
  }, [stars]);

  return (
    <>
      {/* Trophy */}
      <div className="text-6xl mb-3 animate-in zoom-in-50 duration-500">🏆</div>

      {/* Title */}
      <h2 className="text-3xl font-black text-amber-300 animate-in fade-in slide-in-from-top-4 duration-700">
        VICTORY!
      </h2>

      {/* Stars */}
      <div className="flex justify-center gap-2 my-4">
        {[1, 2, 3].map((s) => (
          <span
            key={s}
            className={`text-5xl transition-all duration-500 ${
              s <= showStars
                ? "text-amber-400 scale-125 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]"
                : "text-slate-800 scale-100"
            }`}
            style={{
              transitionDelay: `${s * 100}ms`,
            }}
          >
            ★
          </span>
        ))}
      </div>

      {/* Subtitle */}
      <p className="text-sm font-bold mb-3 animate-in fade-in duration-500" style={{ animationDelay: "0.5s" }}>
        {stars === 3 ? (
          <span className="text-amber-300">⭐ PERFECT CLEAR! ⭐</span>
        ) : stars === 2 ? (
          <span className="text-purple-300">Great Victory!</span>
        ) : (
          <span className="text-emerald-300">Stage Cleared!</span>
        )}
      </p>

      {/* Stats — appear in phase 1 */}
      {phase >= 1 && (
        <div className="grid grid-cols-3 gap-2 my-3 text-xs animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="rounded-lg bg-slate-800/60 p-2">
            <div className="text-slate-400 text-[10px]">KILLS</div>
            <div className="text-amber-300 font-bold text-sm">{kills}</div>
          </div>
          <div className="rounded-lg bg-slate-800/60 p-2">
            <div className="text-slate-400 text-[10px]">MAX COMBO</div>
            <div className="text-purple-300 font-bold text-sm">{maxCombo}x</div>
          </div>
          <div className="rounded-lg bg-slate-800/60 p-2">
            <div className="text-slate-400 text-[10px]">LIVES</div>
            <div className="text-emerald-300 font-bold text-sm">{lives}/{maxLives}</div>
          </div>
        </div>
      )}

      {/* Rewards — appear in phase 2 */}
      {phase >= 2 && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 my-3 animate-in fade-in zoom-in-50 duration-500">
          <div className="text-[10px] text-amber-400 uppercase tracking-wider mb-1">REWARDS EARNED</div>
          <div className="flex justify-center gap-4 text-sm">
            <span className="text-amber-300 font-bold">🪙 {goldEarned}</span>
            <span className="text-emerald-300 font-bold">✦ {Math.floor(goldEarned / 10)}</span>
            <span className="text-purple-300 font-bold">◈ {Math.floor(goldEarned / 50)}</span>
          </div>
        </div>
      )}

      {/* Continue button — appears in phase 3 */}
      {phase >= 3 && (
        <button
          onClick={onContinue}
          className="mt-4 min-h-[52px] px-8 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-purple-600 text-white font-bold text-base hover:from-amber-400 hover:to-purple-500 transition active:scale-95 shadow-lg animate-in fade-in zoom-in-50 duration-500"
        >
          Continue →
        </button>
      )}

      {/* Skip button (tap to skip animation) */}
      {phase < 3 && (
        <button
          onClick={() => { setShowStars(stars); setPhase(3); }}
          className="mt-4 text-xs text-slate-500 hover:text-slate-300 transition"
        >
          Tap to skip →
        </button>
      )}
    </>
  );
}
