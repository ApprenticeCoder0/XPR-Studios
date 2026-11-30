import { TicketSituation } from "../types";

export interface TicketStatusBadgeStyle {
  label: string;
  badgeClass: string;
  dotClass: string;
}

export function getTicketStatusBadgeStyle(status: string): TicketStatusBadgeStyle {
  switch (status) {
    case TicketSituation.RESOLVED:
      return {
        label: TicketSituation.RESOLVED,
        badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35",
        dotClass: "bg-emerald-400",
      };
    case TicketSituation.PENDING:
      return {
        label: TicketSituation.PENDING,
        badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/35",
        dotClass: "bg-amber-400",
      };
    case TicketSituation.COMMUNICATION_PHASE:
      return {
        label: TicketSituation.COMMUNICATION_PHASE,
        badgeClass: "bg-sky-500/15 text-sky-300 border-sky-500/35",
        dotClass: "bg-sky-400",
      };
    case TicketSituation.STAFF_DISCUSSION:
      return {
        label: TicketSituation.STAFF_DISCUSSION,
        badgeClass: "bg-violet-500/15 text-violet-300 border-violet-500/35",
        dotClass: "bg-violet-400",
      };
    case TicketSituation.VISUALIZED:
      return {
        label: TicketSituation.VISUALIZED,
        badgeClass: "bg-teal-500/15 text-teal-300 border-teal-500/35",
        dotClass: "bg-teal-400",
      };
    case TicketSituation.NOT_VISUALIZED:
    default:
      return {
        label: status || TicketSituation.NOT_VISUALIZED,
        badgeClass: "bg-zinc-500/15 text-zinc-300 border-zinc-500/35",
        dotClass: "bg-zinc-400",
      };
  }
}

export interface HighlightSegment {
  text: string;
  match: boolean;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function splitHighlightSegments(text: string, query: string): HighlightSegment[] {
  const trimmedQuery = query.trim();
  if (!trimmedQuery || !text) {
    return [{ text, match: false }];
  }

  const regex = new RegExp(`(${escapeRegExp(trimmedQuery)})`, "gi");
  const parts = text.split(regex);
  if (parts.length <= 1) {
    return [{ text, match: false }];
  }

  const normalizedQuery = trimmedQuery.toLowerCase();
  return parts
    .filter((part) => part.length > 0)
    .map((part) => ({
      text: part,
      match: part.toLowerCase() === normalizedQuery,
    }));
}

export interface TicketSummaryInput {
  id?: string;
  category: string;
  title: string;
  description: string;
  status?: string;
  grade?: string;
  time?: string;
  staffResponse?: string;
  authorId?: string;
  authorName?: string;
  createdAt?: string;
  updatedAt?: string;
}

export function buildTicketSummaryJson(input: TicketSummaryInput): string {
  const payload = {
    studio: "XPR Studio Support Portal",
    exportedAt: new Date().toISOString(),
    ticket: {
      id: input.id || "draft",
      category: input.category,
      title: input.title.trim() || "Untitled Ticket",
      description: input.description.trim(),
      status: input.status || "Draft",
      priority: input.grade || "Normal",
      slaWindow: input.time || "Normal Time",
      staffResponse: input.staffResponse || null,
      authorId: input.authorId || null,
      authorName: input.authorName || null,
      createdAt: input.createdAt || null,
      updatedAt: input.updatedAt || null,
    },
  };
  return JSON.stringify(payload, null, 2);
}

export function buildTicketSummaryFilename(title: string, id?: string): string {
  const rawSlug = (title || id || "ticket")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const suffix = id ? `-${id.replace(/[^a-zA-Z0-9_-]/g, "").slice(-8)}` : "";
  return `xpr-ticket-summary-${rawSlug || "record"}${suffix}.json`;
}

export function mapFirestoreTicketError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error || "");
  const lower = raw.toLowerCase();

  if (lower.includes("requires an index") || lower.includes("failed-precondition")) {
    return "Firestore query index required or not yet active. Please verify Firebase indexes.";
  }
  if (lower.includes("cloud firestore api") || lower.includes("service_disabled")) {
    return "Cloud Firestore API is disabled on this Firebase project. Enable Firestore in Firebase Console.";
  }
  if (lower.includes("permission-denied") || lower.includes("missing or insufficient permissions")) {
    return "Firestore denied read access (permission-denied). Check your published firestore.rules and Firebase sign-in.";
  }
  if (lower.includes("offline") || lower.includes("unavailable") || lower.includes("network")) {
    return "Firestore is unreachable or offline. Check your connection and Firebase project configuration.";
  }
  return "Unable to load tickets from Firestore. Please check Firestore API status, rules, or network.";
}

export function mapFirestoreActionError(error: unknown, fallback: string): string {
  const raw = error instanceof Error ? error.message : String(error || "");
  let extracted = raw;

  if (raw.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(raw) as { error?: unknown };
      if (typeof parsed.error === "string" && parsed.error.trim().length > 0) {
        extracted = parsed.error;
      }
    } catch {
      // Keep raw text when not JSON
    }
  }

  const lower = extracted.toLowerCase();
  if (lower.includes("permission-denied") || lower.includes("missing or insufficient permissions")) {
    return "Permission denied by Firestore rules. Verify your account clearance and published firestore.rules.";
  }
  if (lower.includes("requires an index") || lower.includes("failed-precondition")) {
    return "A required Firestore index or precondition is missing.";
  }
  if (lower.includes("cloud firestore api") || lower.includes("service_disabled")) {
    return "Cloud Firestore API is disabled on this Firebase project.";
  }
  if (lower.includes("offline") || lower.includes("unavailable") || lower.includes("network")) {
    return "Network error: Firestore is currently unreachable.";
  }
  if (lower.includes("not-found")) {
    return "Target document was not found in Firestore.";
  }

  return extracted.trim() && !extracted.trim().startsWith("{") ? extracted : fallback;
}
