import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { subscribeToSiteConfig } from "../firebase";
import {
  BackdropStyle,
  EffectiveTheme,
  SiteThemeId,
  ThemeSelection,
  isValidBackdropStyle,
  isValidThemeId,
  resolveEffectiveTheme,
  sanitizeHexColor,
} from "../utils/theme";

const STORAGE_KEY = "xpr_site_theme_v1";

function loadStoredTheme(): Partial<ThemeSelection> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const next: Partial<ThemeSelection> = {};
    if (isValidThemeId(parsed.themeId)) next.themeId = parsed.themeId;
    const accent = sanitizeHexColor(parsed.accentColor);
    if (accent) next.accentColor = accent;
    if (isValidBackdropStyle(parsed.backdropStyle)) next.backdropStyle = parsed.backdropStyle;
    return Object.keys(next).length > 0 ? next : null;
  } catch {
    return null;
  }
}

function persistStoredTheme(theme: Partial<ThemeSelection> | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!theme) {
      window.localStorage.removeItem(STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(theme));
  } catch {
    // Ignore storage quota or private-browsing failures
  }
}

interface ThemeContextValue {
  effectiveTheme: EffectiveTheme;
  personalTheme: Partial<ThemeSelection> | null;
  globalTheme: Partial<ThemeSelection> | null;
  setPersonalTheme: (selection: Partial<ThemeSelection>) => void;
  resetPersonalTheme: () => void;
  setPreviewGlobalTheme: (selection: Partial<ThemeSelection> | null) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [personalTheme, setPersonalThemeState] = useState<Partial<ThemeSelection> | null>(() =>
    loadStoredTheme()
  );
  const [globalTheme, setGlobalTheme] = useState<Partial<ThemeSelection> | null>(null);
  const [previewGlobalTheme, setPreviewGlobalTheme] = useState<Partial<ThemeSelection> | null>(null);

  useEffect(() => {
    const unsub = subscribeToSiteConfig(
      (cfg) => {
        if (!cfg) {
          setGlobalTheme(null);
          return;
        }
        const nextGlobal: Partial<ThemeSelection> = {};
        if (isValidThemeId(cfg.siteTheme)) nextGlobal.themeId = cfg.siteTheme;
        const accent = sanitizeHexColor(cfg.siteAccentColor);
        if (accent) nextGlobal.accentColor = accent;
        if (isValidBackdropStyle(cfg.siteBackdrop)) nextGlobal.backdropStyle = cfg.siteBackdrop;
        setGlobalTheme(Object.keys(nextGlobal).length > 0 ? nextGlobal : null);
      },
      () => {
        // Non-blocking when Firestore is offline/unconfigured
      }
    );
    return () => unsub();
  }, []);

  const setPersonalTheme = useCallback((selection: Partial<ThemeSelection>) => {
    setPersonalThemeState((prev) => {
      const merged: Partial<ThemeSelection> = {
        ...prev,
        ...selection,
      };
      if (!isValidThemeId(merged.themeId)) delete merged.themeId;
      if (selection.accentColor === "") {
        delete merged.accentColor;
      } else if (merged.accentColor) {
        const cleanAccent = sanitizeHexColor(merged.accentColor);
        if (cleanAccent) merged.accentColor = cleanAccent;
        else delete merged.accentColor;
      }
      if (!isValidBackdropStyle(merged.backdropStyle)) delete merged.backdropStyle;

      const finalValue = Object.keys(merged).length > 0 ? merged : null;
      persistStoredTheme(finalValue);
      return finalValue;
    });
  }, []);

  const resetPersonalTheme = useCallback(() => {
    setPersonalThemeState(null);
    persistStoredTheme(null);
  }, []);

  const activeGlobalTheme = previewGlobalTheme ?? globalTheme;

  const effectiveTheme = useMemo(
    () => resolveEffectiveTheme(personalTheme, activeGlobalTheme),
    [personalTheme, activeGlobalTheme]
  );

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.style.setProperty("--bg", effectiveTheme.bg);
    root.style.setProperty("--surface", effectiveTheme.surface);
    root.style.setProperty("--surface-elevated", effectiveTheme.surfaceElevated);
    root.style.setProperty("--border", effectiveTheme.border);
    root.style.setProperty("--border-strong", effectiveTheme.borderStrong);
    root.style.setProperty("--accent", effectiveTheme.accent);
    root.style.setProperty("--accent-hover", effectiveTheme.accentHover);
    root.style.setProperty("--accent-soft", effectiveTheme.accentSoft);
    root.style.setProperty("--brass", effectiveTheme.accent);
    root.style.setProperty("--brass-hover", effectiveTheme.accentHover);
    root.style.setProperty("--grid-color", effectiveTheme.gridColor);
    root.style.setProperty("--glow-primary", effectiveTheme.glowPrimary);
    root.style.setProperty("--glow-secondary", effectiveTheme.glowSecondary);
    root.dataset.siteTheme = effectiveTheme.id;
    root.dataset.siteBackdrop = effectiveTheme.backdropStyle;
  }, [effectiveTheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      effectiveTheme,
      personalTheme,
      globalTheme: activeGlobalTheme,
      setPersonalTheme,
      resetPersonalTheme,
      setPreviewGlobalTheme,
    }),
    [
      effectiveTheme,
      personalTheme,
      activeGlobalTheme,
      setPersonalTheme,
      resetPersonalTheme,
    ]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
}

export type { SiteThemeId, BackdropStyle };
