import test from "node:test";
import assert from "node:assert/strict";
import {
  getTicketStatusBadgeStyle,
  splitHighlightSegments,
  buildTicketSummaryJson,
  buildTicketSummaryFilename,
  mapFirestoreTicketError,
  mapFirestoreActionError,
} from "./support.ts";
import {
  isValidThemeId,
  isValidBackdropStyle,
  sanitizeHexColor,
  resolveEffectiveTheme,
} from "./theme.ts";
import { TicketSituation } from "../types.ts";

test("getTicketStatusBadgeStyle maps Resolved to green and Pending to yellow/amber", () => {
  const resolved = getTicketStatusBadgeStyle(TicketSituation.RESOLVED);
  assert.equal(resolved.label, "Resolved");
  assert.match(resolved.badgeClass, /emerald/);

  const pending = getTicketStatusBadgeStyle(TicketSituation.PENDING);
  assert.equal(pending.label, "Pending");
  assert.match(pending.badgeClass, /amber/);

  const comm = getTicketStatusBadgeStyle(TicketSituation.COMMUNICATION_PHASE);
  assert.match(comm.badgeClass, /sky/);
});

test("splitHighlightSegments highlights case-insensitive matches safely without regex crashes", () => {
  assert.deepEqual(splitHighlightSegments("Ban Appeal for Wall Maria", ""), [
    { text: "Ban Appeal for Wall Maria", match: false },
  ]);

  assert.deepEqual(splitHighlightSegments("ODM Bug in Wall Maria", "bug"), [
    { text: "ODM ", match: false },
    { text: "Bug", match: true },
    { text: " in Wall Maria", match: false },
  ]);

  // Regex metacharacters in search query must be escaped safely
  const special = splitHighlightSegments("Issue [v2.4] (urgent)", "[v2.4]");
  assert.deepEqual(special, [
    { text: "Issue ", match: false },
    { text: "[v2.4]", match: true },
    { text: " (urgent)", match: false },
  ]);
});

test("buildTicketSummaryJson and filename produce valid offline JSON export", () => {
  const raw = buildTicketSummaryJson({
    id: "TKT-9001",
    category: "Permadeath",
    title: "Character Rollback Request",
    description: "Glitched outside Shiganshina wall during raid.",
    status: "Pending",
    authorId: "uid-1",
    authorName: "Mikasa",
  });
  const parsed = JSON.parse(raw);
  assert.equal(parsed.ticket.id, "TKT-9001");
  assert.equal(parsed.ticket.category, "Permadeath");
  assert.equal(parsed.ticket.title, "Character Rollback Request");
  assert.equal(typeof parsed.exportedAt, "string");

  assert.equal(
    buildTicketSummaryFilename("Character Rollback! #1", "abc12345"),
    "xpr-ticket-summary-character-rollback-1-abc12345.json"
  );
});

test("theme helpers validate theme IDs, hex colors, and precedence", () => {
  assert.equal(isValidThemeId("midnight"), true);
  assert.equal(isValidThemeId("invalid-theme"), false);
  assert.equal(isValidBackdropStyle("ambient"), true);
  assert.equal(isValidBackdropStyle("neon"), false);
  assert.equal(sanitizeHexColor("#38bdf8"), "#38BDF8");
  assert.equal(sanitizeHexColor("javascript:1"), undefined);

  const globalOnly = resolveEffectiveTheme(null, {
    themeId: "forest",
    backdropStyle: "ambient",
  });
  assert.equal(globalOnly.id, "forest");
  assert.equal(globalOnly.backdropStyle, "ambient");
  assert.equal(globalOnly.source, "global");

  const personalOverride = resolveEffectiveTheme(
    { themeId: "crimson", accentColor: "#ff5577", backdropStyle: "solid" },
    { themeId: "forest", backdropStyle: "ambient" }
  );
  assert.equal(personalOverride.id, "crimson");
  assert.equal(personalOverride.accent, "#FF5577");
  assert.equal(personalOverride.backdropStyle, "solid");
  assert.equal(personalOverride.source, "personal");
});

test("mapFirestoreTicketError surfaces actionable cause for index, API, permission, and offline errors", () => {
  assert.match(mapFirestoreTicketError(new Error("The query requires an index")), /index/i);
  assert.match(mapFirestoreTicketError(new Error("Cloud Firestore API has not been used (SERVICE_DISABLED)")), /disabled/i);
  assert.match(mapFirestoreTicketError(new Error("Missing or insufficient permissions")), /permission-denied/i);
  assert.match(mapFirestoreTicketError(new Error("Failed to get document because the client is offline")), /offline/i);
});

test("mapFirestoreActionError unwraps JSON error payloads into human-readable messages", () => {
  const jsonErr = new Error(
    JSON.stringify({
      error: "Missing or insufficient permissions.",
      operationType: "update",
      path: "tickets/abc",
      authInfo: { userId: "u1", email: "hidden@example.com" },
    })
  );
  const mapped = mapFirestoreActionError(jsonErr, "Fallback error");
  assert.match(mapped, /Permission denied/i);
  assert.doesNotMatch(mapped, /hidden@example\.com/);

  assert.equal(mapFirestoreActionError(new Error("Invalid Ticket ID format."), "Fallback error"), "Invalid Ticket ID format.");
});
