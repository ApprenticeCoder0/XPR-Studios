import { User, UserRole, Ticket } from "../types";

const ALLOWED_EXTERNAL_PROTOCOLS = new Set(["https:", "http:"]);

/**
 * Validates and sanitizes user-provided URLs (profile pictures, ad links, videos).
 * Rejects javascript:, data:, vbscript:, file:, and malformed URLs.
 */
export function sanitizeExternalUrl(rawUrl: string): string | null {
  if (typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) return null;

  try {
    const parsed = new URL(trimmed);
    if (!ALLOWED_EXTERNAL_PROTOCOLS.has(parsed.protocol)) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

const PROTECTED_PROFILE_KEYS = new Set([
  "role",
  "badges",
  "id",
  "uid",
  "email",
  "createdAt",
  "isAdmin",
  "permissions",
]);

export interface SafeUserProfileUpdate {
  name?: string;
  bio?: string;
  profilePicture?: string;
  themeColor?: string;
  activityStatus?: boolean;
  privacy?: {
    isPublic: boolean;
    showPortfolio: boolean;
    showStats: boolean;
    showBadges: boolean;
  };
  portfolio?: Array<{ name: string; role: string; views: string }>;
  socials?: Array<{ name: string; connected: boolean; value: string }>;
}

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

/**
 * Strips any RBAC/system-managed keys before writing profile edits to Firestore.
 * Prevents client-side privilege escalation via updateDoc(userRef, payload).
 */
export function sanitizeProfileUpdates(
  input: Record<string, unknown>
): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(input)) {
    if (PROTECTED_PROFILE_KEYS.has(key)) {
      continue;
    }

    if (key === "name" && typeof value === "string") {
      const clean = value.trim().slice(0, 64);
      if (clean.length >= 2) sanitized.name = clean;
    } else if (key === "bio" && typeof value === "string") {
      sanitized.bio = value.trim().slice(0, 300);
    } else if (key === "profilePicture") {
      if (value === "" || value === null) {
        sanitized.profilePicture = null;
      } else if (typeof value === "string") {
        const cleanUrl = sanitizeExternalUrl(value);
        if (cleanUrl) sanitized.profilePicture = cleanUrl;
      }
    } else if (key === "themeColor" && typeof value === "string") {
      if (HEX_COLOR_RE.test(value)) sanitized.themeColor = value;
    } else if (key === "activityStatus" && typeof value === "boolean") {
      sanitized.activityStatus = value;
    } else if (key === "privacy" && value && typeof value === "object") {
      const p = value as Record<string, unknown>;
      sanitized.privacy = {
        isPublic: Boolean(p.isPublic),
        showPortfolio: Boolean(p.showPortfolio),
        showStats: Boolean(p.showStats),
        showBadges: Boolean(p.showBadges),
      };
    } else if (key === "portfolio" && Array.isArray(value)) {
      sanitized.portfolio = value.slice(0, 20).map((item) => {
        const entry = (item || {}) as Record<string, unknown>;
        return {
          name: String(entry.name || "").trim().slice(0, 80),
          role: String(entry.role || "Contributor").trim().slice(0, 60),
          views: String(entry.views || "0").trim().slice(0, 20),
        };
      }).filter((item) => item.name.length > 0);
    } else if (key === "socials" && Array.isArray(value)) {
      sanitized.socials = value.slice(0, 10).map((item) => {
        const entry = (item || {}) as Record<string, unknown>;
        return {
          name: String(entry.name || "").trim().slice(0, 32),
          connected: Boolean(entry.connected),
          value: String(entry.value || "").trim().slice(0, 80),
        };
      }).filter((item) => item.name.length > 0);
    }
  }

  return sanitized;
}

export const ALLOWED_TICKET_CATEGORIES = [
  "Report a user",
  "Appeal your ban",
  "Permadeath",
  "General support",
] as const;

export function validateTicketInput(input: {
  title: string;
  description: string;
  category: string;
}): { valid: true; normalized: { title: string; description: string; category: string } } | { valid: false; error: string } {
  const title = (input.title || "").trim();
  const description = (input.description || "").trim();
  const category = (input.category || "").trim();

  if (title.length < 3 || title.length > 120) {
    return { valid: false, error: "Subject must be between 3 and 120 characters." };
  }
  if (description.length < 10 || description.length > 2000) {
    return { valid: false, error: "Details must be between 10 and 2000 characters." };
  }
  if (!ALLOWED_TICKET_CATEGORIES.includes(category as (typeof ALLOWED_TICKET_CATEGORIES)[number])) {
    return { valid: false, error: "Invalid ticket category selected." };
  }

  return {
    valid: true,
    normalized: { title, description, category },
  };
}

export function validateEmail(email: string): boolean {
  if (typeof email !== "string") return false;
  const trimmed = email.trim();
  if (trimmed.length < 5 || trimmed.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function canAccessStaffPanel(role?: UserRole): boolean {
  return typeof role === "number" && role >= UserRole.STAFF_INITIATE;
}

export function canAccessAdminPanel(role?: UserRole): boolean {
  return typeof role === "number" && role >= UserRole.ADMIN;
}

export function filterTicketsForUser(
  tickets: Ticket[],
  user: Pick<User, "id" | "role"> | null
): Ticket[] {
  if (!user) return [];
  if (canAccessStaffPanel(user.role)) return tickets;
  return tickets.filter((t) => t.authorId === user.id);
}

export function mapFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code?: unknown }).code || "")
      : "";
  const message =
    err instanceof Error ? err.message : typeof err === "string" ? err : "";
  const combined = `${code} ${message}`.toLowerCase();

  if (combined.includes("auth/invalid-credential") || combined.includes("auth/wrong-password") || combined.includes("auth/user-not-found")) {
    return "Invalid email or password.";
  }
  if (combined.includes("auth/email-already-in-use")) {
    return "This email is already registered. Please sign in instead.";
  }
  if (combined.includes("auth/weak-password")) {
    return "Password is too weak. Use at least 6 characters.";
  }
  if (combined.includes("auth/invalid-email")) {
    return "Please enter a valid email address.";
  }
  if (combined.includes("auth/too-many-requests")) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  if (combined.includes("auth/operation-not-allowed")) {
    return "Email/Password sign-in is not enabled in Firebase Authentication Console.";
  }
  if (combined.includes("auth/network-request-failed")) {
    return "Network error while contacting Firebase Authentication.";
  }
  return "Authentication failed. Please verify your credentials and try again.";
}
