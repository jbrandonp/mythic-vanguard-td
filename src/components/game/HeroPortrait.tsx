"use client";
import { useState } from "react";

// Reusable hero portrait component with image + monogram fallback
export function HeroPortrait({
  heroId,
  name,
  color,
  size = 64,
  rounded = "rounded-lg",
  showFallback = true,
}: {
  heroId: string;
  name: string;
  color: string;
  size?: number;
  rounded?: string;
  showFallback?: boolean;
}) {
  const [imgError, setImgError] = useState(false);

  if (!imgError) {
    return (
      <img
        src={`/heroes/${heroId}.png`}
        alt={name}
        width={size}
        height={size}
        className={`${rounded} object-cover w-full h-full`}
        style={{ background: color + "20" }}
        onError={() => setImgError(true)}
      />
    );
  }

  // Fallback: monogram with element color
  return (
    <div
      className={`${rounded} flex items-center justify-center font-bold w-full h-full`}
      style={{
        background: `linear-gradient(135deg, ${color}50, ${color}20)`,
        color,
        fontSize: size * 0.3,
      }}
    >
      {name.slice(0, 2)}
    </div>
  );
}
