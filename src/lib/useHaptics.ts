"use client";

// Haptic feedback hook using the Vibration API
// Falls back gracefully on devices without vibration support

export function useHaptics() {
  const vibrate = (pattern: number | number[] = 10) => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Silently fail — vibration not supported
      }
    }
  };

  return {
    // Light tap — for button presses, tab switches
    tap: () => vibrate(8),
    // Medium tap — for selections, confirmations
    select: () => vibrate(15),
    // Strong tap — for rewards, level ups, victories
    reward: () => vibrate([10, 30, 20]),
    // Double tap — for errors, warnings
    error: () => vibrate([20, 50, 20]),
    // Long buzz — for boss kills, legendary pulls
    epic: () => vibrate([20, 40, 20, 40, 30]),
    // Success pattern — for stage clears, achievements
    success: () => vibrate([10, 20, 10, 20, 30]),
  };
}
