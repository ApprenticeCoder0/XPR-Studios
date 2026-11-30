import React from "react";
import { useTheme } from "../contexts/ThemeContext";

/**
 * Theme-aware backdrop supporting cartographic grid, ambient radial glow,
 * or minimalist solid surface without heavy particle loops.
 */
export function InteractiveBackground() {
  const { effectiveTheme } = useTheme();
  const { backdropStyle, gridColor, glowPrimary, glowSecondary } = effectiveTheme;

  if (backdropStyle === "solid") {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden transition-opacity duration-500"
    >
      {backdropStyle === "grid" && (
        <div
          className="absolute inset-0 opacity-[0.055]"
          style={{
            backgroundImage: `linear-gradient(to right, ${gridColor} 1px, transparent 1px), linear-gradient(to bottom, ${gridColor} 1px, transparent 1px)`,
            backgroundSize: "72px 72px",
          }}
        />
      )}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at 75% 15%, ${glowPrimary}, transparent 50%), radial-gradient(circle at 20% 85%, ${glowSecondary}, transparent 50%)`,
        }}
      />
    </div>
  );
}
