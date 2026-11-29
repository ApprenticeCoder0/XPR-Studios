import React, { createContext, useContext, useState, useEffect, useRef, useCallback, ReactNode } from "react";
import { useToast } from "./ToastContext";

export interface Achievement {
  id: string;
  name: string;
  desc: string;
  icon: string;
  unlockedAt?: number;
}

export const ALL_ACHIEVEMENTS: Achievement[] = [
  { id: "first_login", name: "Cadet Dossier", desc: "Opened your Personnel Profile page", icon: "🪪" },
  { id: "explorer", name: "Portal Explorer", desc: "Visited at least five sections of the hub", icon: "🧭" },
  { id: "social", name: "Regiment Muster", desc: "Checked Community Events & Charter", icon: "⚔️" },
  { id: "lore", name: "Field Manual", desc: "Consulted the Official Studio Wiki", icon: "📖" },
  { id: "map", name: "Cartographer", desc: "Inspected the Walls & Sector Atlas", icon: "🗺️" },
  { id: "rules", name: "Disciplinary Ledger", desc: "Reviewed the Public Ban Database", icon: "⚖️" },
];

interface AchievementContextType {
  unlockedIds: string[];
  unlockAchievement: (id: string) => void;
  trackNavigation: (view: string) => void;
}

const AchievementContext = createContext<AchievementContextType | undefined>(undefined);

const VALID_IDS = new Set(ALL_ACHIEVEMENTS.map((a) => a.id));

export const AchievementProvider = ({ children }: { children: ReactNode }) => {
  const [unlockedIds, setUnlockedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("studio_achievements");
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string" && VALID_IDS.has(id)) : [];
    } catch {
      return [];
    }
  });

  const unlockedRef = useRef<Set<string>>(new Set(unlockedIds));
  const [visitedViews, setVisitedViews] = useState<string[]>([]);
  const { addToast } = useToast();

  useEffect(() => {
    try {
      localStorage.setItem("studio_achievements", JSON.stringify(unlockedIds));
    } catch {
      // ignore storage quota errors
    }
  }, [unlockedIds]);

  const unlockAchievement = useCallback(
    (id: string) => {
      if (!VALID_IDS.has(id) || unlockedRef.current.has(id)) return;
      unlockedRef.current.add(id);

      setUnlockedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));

      const achievement = ALL_ACHIEVEMENTS.find((a) => a.id === id);
      if (achievement) {
        setTimeout(() => {
          addToast(`Milestone unlocked: ${achievement.name}`, "success");
        }, 50);
      }
    },
    [addToast]
  );

  const trackNavigation = useCallback(
    (view: string) => {
      setVisitedViews((prev) => {
        if (prev.includes(view)) return prev;
        const next = [...prev, view];
        if (next.length >= 5) {
          setTimeout(() => unlockAchievement("explorer"), 50);
        }
        return next;
      });

      if (view === "dashboard") setTimeout(() => unlockAchievement("first_login"), 50);
      if (view === "community") setTimeout(() => unlockAchievement("social"), 50);
      if (view === "wiki") setTimeout(() => unlockAchievement("lore"), 50);
      if (view === "map") setTimeout(() => unlockAchievement("map"), 50);
      if (view === "bans") setTimeout(() => unlockAchievement("rules"), 50);
    },
    [unlockAchievement]
  );

  return (
    <AchievementContext.Provider value={{ unlockedIds, unlockAchievement, trackNavigation }}>
      {children}
    </AchievementContext.Provider>
  );
};

export const useAchievements = () => {
  const context = useContext(AchievementContext);
  if (context === undefined) {
    throw new Error("useAchievements must be used within an AchievementProvider");
  }
  return context;
};
