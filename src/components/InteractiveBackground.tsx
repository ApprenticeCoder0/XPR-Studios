import React from "react";

/**
 * Lightweight architectural cartographic grid backdrop replacing the heavy
 * 60fps canvas + GSAP particle loop.
 */
export function InteractiveBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
    >
      <div
        className="absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(237, 234, 226, 0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(237, 234, 226, 0.35) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 75% 15%, rgba(196, 160, 72, 0.05), transparent 50%), radial-gradient(circle at 20% 85%, rgba(94, 107, 80, 0.05), transparent 50%)",
        }}
      />
    </div>
  );
}
