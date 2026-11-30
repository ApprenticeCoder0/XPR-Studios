import React, { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Palette, RotateCcw, X } from "lucide-react";
import { useTheme } from "../contexts/ThemeContext";
import {
  BackdropStyle,
  SITE_THEMES,
  THEME_PRESET_LIST,
  sanitizeHexColor,
} from "../utils/theme";

interface ThemePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const BACKDROP_OPTIONS: { id: BackdropStyle; label: string; desc: string }[] = [
  { id: "grid", label: "Architectural Grid", desc: "Subtle cartographic lines + glow" },
  { id: "ambient", label: "Ambient Glow", desc: "Clean radial atmosphere without grid lines" },
  { id: "solid", label: "Pure Solid", desc: "Minimalist flat surface" },
];

export function ThemePickerModal({ isOpen, onClose }: ThemePickerModalProps) {
  const {
    effectiveTheme,
    personalTheme,
    globalTheme,
    setPersonalTheme,
    resetPersonalTheme,
  } = useTheme();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const activePreset = SITE_THEMES[effectiveTheme.id];
  const hasCustomAccent = Boolean(
    personalTheme?.accentColor && sanitizeHexColor(personalTheme.accentColor)
  );
  const globalPresetName =
    globalTheme?.themeId && SITE_THEMES[globalTheme.themeId]
      ? SITE_THEMES[globalTheme.themeId].name
      : "Obsidian Brass";

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="theme-picker-title"
            initial={{ scale: 0.96, y: 16 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.96, y: 16 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-[var(--surface)] border border-[var(--border-strong)] rounded-lg p-6 sm:p-8 relative shadow-2xl overflow-hidden"
          >
            <div
              className="absolute top-0 left-0 w-full h-[2px]"
              style={{
                background: `linear-gradient(90deg, transparent, ${effectiveTheme.accent}, transparent)`,
              }}
            />

            <div className="flex items-start justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-md flex items-center justify-center border"
                  style={{
                    backgroundColor: effectiveTheme.accentSoft,
                    borderColor: effectiveTheme.borderStrong,
                    color: effectiveTheme.accent,
                  }}
                >
                  <Palette size={18} />
                </div>
                <div>
                  <h2
                    id="theme-picker-title"
                    className="text-xl font-serif italic text-white"
                  >
                    Site Appearance &amp; Theme
                  </h2>
                  <p className="text-[11px] font-mono text-white/50 mt-0.5">
                    Personal preference saved locally • Site default:{" "}
                    <span className="text-white/80">{globalPresetName}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close theme settings"
                onClick={onClose}
                className="text-white/40 hover:text-white transition-colors p-1"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-6">
              {/* Color Themes */}
              <div>
                <h3 className="text-[10px] uppercase tracking-[0.2em] font-mono text-white/60 mb-3">
                  Color Palette
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {THEME_PRESET_LIST.map((preset) => {
                    const selected = effectiveTheme.id === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          setPersonalTheme({
                            themeId: preset.id,
                            accentColor: "",
                          })
                        }
                        className={`text-left p-3.5 rounded-md border transition-all flex items-center justify-between gap-3 ${
                          selected
                            ? "border-[var(--accent)] bg-white/5"
                            : "border-[var(--border)] bg-black/30 hover:border-white/30"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-8 h-8 rounded-md border border-white/15 shrink-0 flex items-center justify-center"
                            style={{ backgroundColor: preset.bg }}
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-full"
                              style={{ backgroundColor: preset.accent }}
                            />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-white">
                              {preset.name}
                            </p>
                            <p className="text-[10px] text-white/50 leading-snug mt-0.5">
                              {preset.description}
                            </p>
                          </div>
                        </div>
                        {selected && (
                          <Check
                            size={16}
                            style={{ color: effectiveTheme.accent }}
                            className="shrink-0"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Backdrop Style */}
              <div>
                <h3 className="text-[10px] uppercase tracking-[0.2em] font-mono text-white/60 mb-3">
                  Backdrop Style
                </h3>
                <div className="grid grid-cols-3 gap-2.5">
                  {BACKDROP_OPTIONS.map((option) => {
                    const selected = effectiveTheme.backdropStyle === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setPersonalTheme({ backdropStyle: option.id })}
                        className={`p-3 rounded-md border text-left transition-all ${
                          selected
                            ? "border-[var(--accent)] bg-white/5 text-white"
                            : "border-[var(--border)] bg-black/30 text-white/60 hover:text-white hover:border-white/30"
                        }`}
                      >
                        <p className="text-xs font-medium">{option.label}</p>
                        <p className="text-[10px] text-white/45 mt-1 leading-snug">
                          {option.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Accent */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-5">
                <div className="flex items-center gap-3">
                  <label
                    htmlFor="personal-accent-color"
                    className="text-[10px] uppercase tracking-[0.2em] font-mono text-white/60"
                  >
                    Custom Accent
                  </label>
                  <input
                    id="personal-accent-color"
                    type="color"
                    value={effectiveTheme.accent}
                    onChange={(e) =>
                      setPersonalTheme({
                        themeId: effectiveTheme.id,
                        accentColor: e.target.value,
                      })
                    }
                    className="w-8 h-8 rounded cursor-pointer bg-transparent border border-white/20"
                  />
                  <span className="text-xs font-mono text-white/75">
                    {effectiveTheme.accent}
                  </span>
                  {hasCustomAccent && (
                    <button
                      type="button"
                      onClick={() =>
                        setPersonalTheme({
                          themeId: activePreset.id,
                          accentColor: "",
                        })
                      }
                      className="text-[10px] uppercase tracking-wider text-white/50 hover:text-white underline"
                    >
                      Use preset accent
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {personalTheme && (
                    <button
                      type="button"
                      onClick={resetPersonalTheme}
                      className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider px-3 py-2 rounded border border-[var(--border-strong)] text-white/70 hover:text-white hover:border-white/40 transition-colors"
                    >
                      <RotateCcw size={12} />
                      Reset to Site Default
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    className="text-[10px] uppercase tracking-[0.2em] px-5 py-2 rounded font-bold text-black transition-colors"
                    style={{ backgroundColor: effectiveTheme.accent }}
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
