"use client";

import { useState, useRef, useEffect } from "react";
import { useHaptics } from "@/lib/useHaptics";

interface TouchButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
  haptic?: "tap" | "select" | "reward" | "epic" | "success" | "none";
  variant?: "default" | "primary" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
}

// Touch-optimized button with:
// - 48px minimum touch target (Google Material)
// - Scale-down-on-press animation (tactile feedback)
// - Haptic vibration on tap
// - Active state styling
export function TouchButton({
  children,
  onClick,
  disabled = false,
  className = "",
  style = {},
  haptic = "tap",
  variant = "default",
  size = "md",
}: TouchButtonProps) {
  const [pressed, setPressed] = useState(false);
  const [ripple, setRipple] = useState<{ x: number; y: number; id: number } | null>(null);
  const haptics = useHaptics();
  const buttonRef = useRef<HTMLButtonElement>(null);

  const sizeClasses = {
    sm: "min-h-[40px] px-3 py-2 text-xs",
    md: "min-h-[48px] px-4 py-3 text-sm",
    lg: "min-h-[56px] px-6 py-4 text-base",
  };

  const variantClasses = {
    default: "bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700",
    primary: "bg-gradient-to-r from-amber-500 to-purple-600 hover:from-amber-400 hover:to-purple-500 text-white shadow-lg",
    danger: "bg-red-600 hover:bg-red-500 text-white",
    ghost: "bg-transparent hover:bg-slate-800/50 text-slate-300",
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (disabled) return;
    setPressed(true);
    // Create ripple at touch point
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) {
      setRipple({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        id: Date.now(),
      });
    }
  };

  const handlePointerUp = () => {
    setPressed(false);
  };

  const handleClick = () => {
    if (disabled) return;
    // Trigger haptic
    if (haptic !== "none") {
      haptics[haptic]();
    }
    onClick?.();
  };

  // Clean up ripple after animation
  useEffect(() => {
    if (ripple) {
      const timer = setTimeout(() => setRipple(null), 600);
      return () => clearTimeout(timer);
    }
  }, [ripple]);

  return (
    <button
      ref={buttonRef}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onClick={handleClick}
      disabled={disabled}
      className={`
        relative overflow-hidden
        select-none touch-manipulation
        transition-all duration-150 ease-out
        active:scale-95
        ${pressed ? "scale-95 brightness-110" : "scale-100"}
        ${sizeClasses[size]}
        ${variantClasses[variant]}
        ${disabled ? "opacity-40 pointer-events-none" : "cursor-pointer"}
        ${className}
      `}
      style={{
        WebkitTapHighlightColor: "transparent",
        WebkitTouchCallout: "none",
        userSelect: "none",
        ...style,
      }}
    >
      {children}
      {/* Ripple effect */}
      {ripple && (
        <span
          className="absolute rounded-full bg-white/30 pointer-events-none animate-ping"
          style={{
            left: ripple.x - 20,
            top: ripple.y - 20,
            width: 40,
            height: 40,
            animationDuration: "0.6s",
          }}
        />
      )}
    </button>
  );
}
