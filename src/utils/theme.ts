export type SiteThemeId =
  | "obsidian"
  | "midnight"
  | "forest"
  | "crimson"
  | "amethyst"
  | "bronze";

export type BackdropStyle = "grid" | "ambient" | "solid";

export interface ThemePreset {
  id: SiteThemeId;
  name: string;
  description: string;
  bg: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  borderStrong: string;
  accent: string;
  accentHover: string;
  accentSoft: string;
  gridColor: string;
  glowPrimary: string;
  glowSecondary: string;
}

export const SITE_THEMES: Record<SiteThemeId, ThemePreset> = {
  obsidian: {
    id: "obsidian",
    name: "Obsidian Brass",
    description: "Signature dark slate and brass gold.",
    bg: "#0D0E10",
    surface: "#141618",
    surfaceElevated: "#1B1E21",
    border: "#26292D",
    borderStrong: "#373B42",
    accent: "#D4AF37",
    accentHover: "#E5C454",
    accentSoft: "rgba(212, 175, 55, 0.14)",
    gridColor: "rgba(237, 234, 226, 0.35)",
    glowPrimary: "rgba(212, 175, 55, 0.06)",
    glowSecondary: "rgba(94, 107, 80, 0.05)",
  },
  midnight: {
    id: "midnight",
    name: "Midnight Cobalt",
    description: "Deep navy atmosphere with sky-cyan highlights.",
    bg: "#07101F",
    surface: "#0E1A30",
    surfaceElevated: "#152542",
    border: "#1E3254",
    borderStrong: "#2B4673",
    accent: "#38BDF8",
    accentHover: "#7DD3FC",
    accentSoft: "rgba(56, 189, 248, 0.14)",
    gridColor: "rgba(125, 211, 252, 0.25)",
    glowPrimary: "rgba(56, 189, 248, 0.09)",
    glowSecondary: "rgba(99, 102, 241, 0.07)",
  },
  forest: {
    id: "forest",
    name: "Survey Emerald",
    description: "Deep pine canvas with regiment emerald accent.",
    bg: "#06130E",
    surface: "#0D2018",
    surfaceElevated: "#142E23",
    border: "#1C3D2F",
    borderStrong: "#285542",
    accent: "#34D399",
    accentHover: "#6EE7B7",
    accentSoft: "rgba(52, 211, 153, 0.14)",
    gridColor: "rgba(110, 231, 183, 0.22)",
    glowPrimary: "rgba(52, 211, 153, 0.08)",
    glowSecondary: "rgba(212, 175, 55, 0.05)",
  },
  crimson: {
    id: "crimson",
    name: "Crimson Citadel",
    description: "Burgundy shadow backdrop with vivid crimson accent.",
    bg: "#16080C",
    surface: "#230F15",
    surfaceElevated: "#30161E",
    border: "#401E28",
    borderStrong: "#592A37",
    accent: "#FB7185",
    accentHover: "#FDA4AF",
    accentSoft: "rgba(251, 113, 133, 0.14)",
    gridColor: "rgba(253, 164, 175, 0.22)",
    glowPrimary: "rgba(244, 63, 94, 0.09)",
    glowSecondary: "rgba(217, 119, 6, 0.05)",
  },
  amethyst: {
    id: "amethyst",
    name: "Royal Amethyst",
    description: "Twilight indigo canvas with violet accent.",
    bg: "#0F091A",
    surface: "#1A112B",
    surfaceElevated: "#24193B",
    border: "#32234F",
    borderStrong: "#45316B",
    accent: "#A78BFA",
    accentHover: "#C4B5FD",
    accentSoft: "rgba(167, 139, 250, 0.14)",
    gridColor: "rgba(196, 181, 253, 0.22)",
    glowPrimary: "rgba(167, 139, 250, 0.09)",
    glowSecondary: "rgba(56, 189, 248, 0.05)",
  },
  bronze: {
    id: "bronze",
    name: "Copper Ember",
    description: "Warm espresso slate with amber copper accent.",
    bg: "#140D07",
    surface: "#21170E",
    surfaceElevated: "#2D2014",
    border: "#3D2B1B",
    borderStrong: "#573D26",
    accent: "#F59E0B",
    accentHover: "#FBBF24",
    accentSoft: "rgba(245, 158, 11, 0.14)",
    gridColor: "rgba(251, 191, 36, 0.22)",
    glowPrimary: "rgba(245, 158, 11, 0.08)",
    glowSecondary: "rgba(234, 88, 12, 0.06)",
  },
};

export const THEME_PRESET_LIST: ThemePreset[] = Object.values(SITE_THEMES);

export interface ThemeSelection {
  themeId: SiteThemeId;
  accentColor?: string;
  backdropStyle: BackdropStyle;
}

export interface EffectiveTheme extends ThemePreset {
  backdropStyle: BackdropStyle;
  source: "personal" | "global" | "default";
}

export function isValidThemeId(val: unknown): val is SiteThemeId {
  return typeof val === "string" && Object.prototype.hasOwnProperty.call(SITE_THEMES, val);
}

export function isValidBackdropStyle(val: unknown): val is BackdropStyle {
  return val === "grid" || val === "ambient" || val === "solid";
}

export function sanitizeHexColor(val: unknown): string | undefined {
  if (typeof val !== "string") return undefined;
  const trimmed = val.trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed.toUpperCase() : undefined;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function resolveEffectiveTheme(
  personal: Partial<ThemeSelection> | null | undefined,
  global: Partial<ThemeSelection> | null | undefined
): EffectiveTheme {
  const hasPersonal = Boolean(
    personal && (isValidThemeId(personal.themeId) || sanitizeHexColor(personal.accentColor) || isValidBackdropStyle(personal.backdropStyle))
  );
  const hasGlobal = Boolean(
    global && (isValidThemeId(global.themeId) || sanitizeHexColor(global.accentColor) || isValidBackdropStyle(global.backdropStyle))
  );

  const chosenId: SiteThemeId =
    (personal && isValidThemeId(personal.themeId) ? personal.themeId : undefined) ||
    (global && isValidThemeId(global.themeId) ? global.themeId : undefined) ||
    "obsidian";

  const base = SITE_THEMES[chosenId];

  const customAccent =
    (personal ? sanitizeHexColor(personal.accentColor) : undefined) ||
    (global ? sanitizeHexColor(global.accentColor) : undefined);

  const backdropStyle: BackdropStyle =
    (personal && isValidBackdropStyle(personal.backdropStyle) ? personal.backdropStyle : undefined) ||
    (global && isValidBackdropStyle(global.backdropStyle) ? global.backdropStyle : undefined) ||
    "grid";

  const accent = customAccent || base.accent;
  const accentSoft = customAccent ? hexToRgba(customAccent, 0.14) : base.accentSoft;
  const glowPrimary = customAccent ? hexToRgba(customAccent, 0.08) : base.glowPrimary;

  return {
    ...base,
    accent,
    accentHover: customAccent || base.accentHover,
    accentSoft,
    glowPrimary,
    backdropStyle,
    source: hasPersonal ? "personal" : hasGlobal ? "global" : "default",
  };
}
