import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Map as MapIcon,
  Home,
  IdCard,
  Network,
  List,
  Users,
  HelpCircle,
  Gavel,
  Search,
  Menu,
  X,
  User as UserIcon,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "home", label: "Home", icon: Home },
  { id: "dashboard", label: "Dashboard", icon: UserIcon },
  { id: "map", label: "Map", icon: MapIcon },
  { id: "about", label: "About", icon: IdCard },
  { id: "projects", label: "Projects", icon: Network },
  { id: "blog", label: "Blog", icon: List },
  { id: "community", label: "Community", icon: Users },
  { id: "support", label: "Support", icon: HelpCircle },
  { id: "bans", label: "Bans", icon: Gavel },
  { id: "wiki", label: "Wiki", icon: Search },
];

interface NavigationProps {
  currentView: string;
  onNavigate: (view: string) => void;
}

export function Navigation({ currentView, onNavigate }: NavigationProps) {
  const [isOpen, setIsOpen] = useState(false);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing or holding modifier keys
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement ||
        (e.target instanceof HTMLElement && e.target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "m" || e.key === "M") {
        setIsOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <>
      <div className="hidden lg:flex items-center gap-4 xl:gap-6">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <motion.button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.95 }}
              className={`flex items-center gap-1.5 transition-all duration-300 relative whitespace-nowrap ${
                isActive
                  ? "text-[var(--accent)] font-bold"
                  : "text-white/60 hover:text-white/90 font-medium"
              }`}
            >
              <Icon
                size={14}
                className={isActive ? "text-[var(--accent)]" : "opacity-70"}
              />
              <span className="text-[10px] tracking-[0.16em] uppercase">
                {item.label}
              </span>
              {isActive && (
                <motion.div
                  layoutId="navIndicator"
                  className="absolute -bottom-6 left-0 right-0 h-[2px] bg-[var(--accent)] shadow-[0_0_10px_var(--accent)]"
                />
              )}
            </motion.button>
          );
        })}
      </div>

      <button
        type="button"
        aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={isOpen}
        className="lg:hidden text-white/80 hover:text-[var(--accent)] transition-colors p-2"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-20 left-0 w-full bg-[var(--bg)]/95 backdrop-blur-xl border-b border-[var(--border)] flex flex-col py-4 z-40 shadow-2xl lg:hidden"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onNavigate(item.id);
                    setIsOpen(false);
                  }}
                  className={`flex items-center gap-4 px-8 py-4 transition-colors ${
                    isActive
                      ? "bg-[var(--surface)] border-l-2 border-[var(--accent)] text-[var(--accent)]"
                      : "text-white/60 hover:bg-[var(--surface)] hover:text-white"
                  }`}
                >
                  <Icon
                    size={18}
                    className={isActive ? "text-[var(--accent)]" : "opacity-70"}
                  />
                  <span className="text-xs tracking-[0.2em] uppercase">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
