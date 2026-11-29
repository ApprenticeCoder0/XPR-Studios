import React from "react";

export function ActivityFeed() {
  return (
    <div className="bg-[#111] border border-[#222] rounded-xl p-6 relative overflow-hidden h-full flex flex-col justify-center">
      <h3 className="text-lg font-serif italic text-white/90 mb-3">
        Activity Feed
      </h3>
      <span className="text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded bg-yellow-500/10 text-yellow-400 border border-yellow-500/30 w-fit mb-3">
        Backend Stream Pending
      </span>
      <p className="text-xs text-white/50 leading-relaxed">
        Cross-server player connection and moderation events require an authenticated webhook stream from your Roblox game backend. Synthetic events are disabled.
      </p>
    </div>
  );
}
