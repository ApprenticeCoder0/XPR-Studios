import React from "react";
import { Activity } from "lucide-react";

export function ServerHealth() {
  return (
    <div className="bg-[#111] border border-[#222] rounded-xl p-6 relative overflow-hidden h-full flex flex-col justify-center">
      <h3 className="text-lg font-serif italic text-white/90 mb-3 flex items-center gap-2">
        <Activity size={18} className="text-[#D4AF37]" /> Server Health
      </h3>
      <span className="text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded bg-yellow-500/10 text-yellow-400 border border-yellow-500/30 w-fit mb-3">
        Telemetry Integration Pending
      </span>
      <p className="text-xs text-white/50 leading-relaxed">
        Live game-server TPS, CPU, and latency telemetry require a connected Roblox Open Cloud / backend telemetry collector. Simulated metrics have been disabled.
      </p>
    </div>
  );
}
