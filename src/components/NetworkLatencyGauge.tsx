import React from "react";

export function NetworkLatencyGauge() {
  return (
    <div className="flex flex-col items-center text-center p-4 bg-[#111] border border-[#222] rounded-xl">
      <div className="text-xs font-mono uppercase tracking-widest text-yellow-400 mb-1">
        Telemetry Offline
      </div>
      <div className="text-[10px] uppercase tracking-widest text-white/50">
        Connect Game-Server Ping Probe
      </div>
    </div>
  );
}
