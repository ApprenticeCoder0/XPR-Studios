import test from "node:test";
import assert from "node:assert/strict";
import {
  sanitizeExternalUrl,
  sanitizeProfileUpdates,
  validateTicketInput,
  validateEmail,
  canAccessStaffPanel,
  canAccessAdminPanel,
  filterTicketsForUser,
  mapFirebaseAuthError,
} from "./security.ts";
import { resolveViteBasePath } from "./viteBase.ts";
import { normalizeFirebaseConfig, DEFAULT_PUBLIC_FIREBASE_CONFIG } from "../config/env.ts";
import { UserRole, TicketSituation, TicketGrade, TicketTime, Ticket } from "../types.ts";

test("sanitizeExternalUrl allows https/http and blocks javascript/data URIs", () => {
  assert.equal(sanitizeExternalUrl("https://xpr-studio.com/avatar.png"), "https://xpr-studio.com/avatar.png");
  assert.equal(sanitizeExternalUrl("http://localhost:3000/img.png"), "http://localhost:3000/img.png");
  assert.equal(sanitizeExternalUrl("javascript:alert(1)"), null);
  assert.equal(sanitizeExternalUrl("data:text/html,<script>alert(1)</script>"), null);
  assert.equal(sanitizeExternalUrl("vbscript:msgbox(1)"), null);
  assert.equal(sanitizeExternalUrl("not a url"), null);
});

test("sanitizeProfileUpdates strips role, badges, email, id and unsafe URLs", () => {
  const dirty = {
    name: "  Scout_One  ",
    bio: "  Survey Corps  ",
    role: UserRole.ADMIN,
    badges: ["Director"],
    email: "attacker@evil.com",
    id: "other-uid",
    isAdmin: true,
    profilePicture: "javascript:alert(1)",
    themeColor: "#D4AF37",
  };

  const clean = sanitizeProfileUpdates(dirty);
  assert.equal(clean.name, "Scout_One");
  assert.equal(clean.bio, "Survey Corps");
  assert.equal(clean.themeColor, "#D4AF37");
  assert.equal("role" in clean, false);
  assert.equal("badges" in clean, false);
  assert.equal("email" in clean, false);
  assert.equal("id" in clean, false);
  assert.equal("isAdmin" in clean, false);
  assert.equal("profilePicture" in clean, false);
});

test("validateTicketInput rejects invalid categories and out-of-bounds payloads", () => {
  assert.equal(
    validateTicketInput({ title: "Hi", description: "Too short", category: "General support" }).valid,
    false
  );
  assert.equal(
    validateTicketInput({ title: "Valid Subject", description: "Detailed issue description.", category: "FakeCategory" }).valid,
    false
  );
  const ok = validateTicketInput({
    title: "  Bug report  ",
    description: "  Cannot open gate at Wall Rose sector.  ",
    category: "General support",
  });
  assert.equal(ok.valid, true);
  if (ok.valid) {
    assert.equal(ok.normalized.title, "Bug report");
  }
});

test("validateEmail validates standard email formats", () => {
  assert.equal(validateEmail("player@xprstudio.com"), true);
  assert.equal(validateEmail("bad-email"), false);
  assert.equal(validateEmail(""), false);
});

test("RBAC role guards enforce minimum clearance strictly", () => {
  assert.equal(canAccessStaffPanel(UserRole.GUEST), false);
  assert.equal(canAccessStaffPanel(UserRole.USER), false);
  assert.equal(canAccessStaffPanel(UserRole.PARTNERSHIP), false);
  assert.equal(canAccessStaffPanel(UserRole.STAFF_INITIATE), true);
  assert.equal(canAccessAdminPanel(UserRole.STAFF_HEAD), false);
  assert.equal(canAccessAdminPanel(UserRole.ADMIN), true);
});

test("filterTicketsForUser scopes non-staff users to their own tickets", () => {
  const sample: Ticket[] = [
    {
      id: "1",
      title: "Mine",
      description: "My ticket",
      authorId: "u1",
      category: "General support",
      createdAt: "2026-01-01T00:00:00Z",
      situation: TicketSituation.PENDING,
      grade: TicketGrade.NORMAL,
      time: TicketTime.NORMAL_TIME,
    },
    {
      id: "2",
      title: "Theirs",
      description: "Other ticket",
      authorId: "u2",
      category: "General support",
      createdAt: "2026-01-01T00:00:00Z",
      situation: TicketSituation.PENDING,
      grade: TicketGrade.NORMAL,
      time: TicketTime.NORMAL_TIME,
    },
  ];

  assert.equal(filterTicketsForUser(sample, null).length, 0);
  assert.deepEqual(
    filterTicketsForUser(sample, { id: "u1", role: UserRole.USER }).map((t) => t.id),
    ["1"]
  );
  assert.equal(
    filterTicketsForUser(sample, { id: "u1", role: UserRole.STAFF_INITIATE }).length,
    2
  );
});

test("mapFirebaseAuthError returns safe user-facing messages", () => {
  assert.equal(mapFirebaseAuthError({ code: "auth/wrong-password" }), "Invalid email or password.");
  assert.equal(mapFirebaseAuthError({ code: "auth/email-already-in-use" }), "This email is already registered. Please sign in instead.");
});

test("resolveViteBasePath ensures valid GitHub Pages base paths", () => {
  assert.equal(resolveViteBasePath(undefined), "./");
  assert.equal(resolveViteBasePath(""), "./");
  assert.equal(resolveViteBasePath("./"), "./");
  assert.equal(resolveViteBasePath("/"), "/");
  assert.equal(resolveViteBasePath("XPR-Studio"), "/XPR-Studio/");
  assert.equal(resolveViteBasePath("/XPR-Studio"), "/XPR-Studio/");
  assert.equal(resolveViteBasePath("/XPR-Studio/"), "/XPR-Studio/");
});

test("normalizeFirebaseConfig heals whitespace, Alza typo, and https prefixes in env vars", () => {
  const normalized = normalizeFirebaseConfig({
    VITE_FIREBASE_API_KEY: "AlzaSyCkf_KTemBBtzNYjFor VX7PE-BKYWyHSH4",
    VITE_FIREBASE_AUTH_DOMAIN: "https://xpr-studio-website.firebaseapp.com",
    VITE_FIREBASE_STORAGE_BUCKET: "https://xpr-studio-website.firebasestorage.app/",
    VITE_FIREBASE_APP_ID: "1:875608407852:web:52a27c 8c72d0fff2c4f689",
    VITE_FIREBASE_PROJECT_ID: " xpr-studio-website ",
  });

  assert.equal(normalized.apiKey, DEFAULT_PUBLIC_FIREBASE_CONFIG.apiKey);
  assert.equal(normalized.authDomain, "xpr-studio-website.firebaseapp.com");
  assert.equal(normalized.storageBucket, "xpr-studio-website.firebasestorage.app");
  assert.equal(normalized.appId, "1:875608407852:web:52a27c8c72d0fff2c4f689");
  assert.equal(normalized.projectId, "xpr-studio-website");

  const fallbackOnGarbage = normalizeFirebaseConfig({
    VITE_FIREBASE_API_KEY: "invalid-key",
    VITE_FIREBASE_APP_ID: "not-an-app-id",
  });
  assert.equal(fallbackOnGarbage.apiKey, DEFAULT_PUBLIC_FIREBASE_CONFIG.apiKey);
  assert.equal(fallbackOnGarbage.appId, DEFAULT_PUBLIC_FIREBASE_CONFIG.appId);
});
