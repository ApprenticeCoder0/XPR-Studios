import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const rulesPath = path.resolve(process.cwd(), "firestore.rules");
const rules = fs.readFileSync(rulesPath, "utf8");
const blueprint = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), "firebase-blueprint.json"), "utf8")
);

test("firestore.rules starts with global default-deny catch-all", () => {
  assert.match(rules, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
});

test("Every collection in firebase-blueprint.json has an explicit match block in firestore.rules", () => {
  const paths = Object.keys(blueprint.firestore);
  for (const colPath of paths) {
    const segment = colPath.split("/")[1];
    assert.ok(
      rules.includes(`match /${segment}/`),
      `Missing match block for collection /${segment}`
    );
  }
});

test("admins collection forbids all client writes and role self-escalation is blocked", () => {
  const adminsBlock = rules.slice(rules.indexOf("match /admins/"), rules.indexOf("match /roles/"));
  assert.match(adminsBlock, /allow list, create, update, delete: if false;/);
  assert.ok(!rules.includes("request.auth.token.role"), "Must not trust arbitrary client token claims without DB validation");
  assert.ok(!rules.includes("email.includes"), "Must never derive role from email substrings");
});

test("PII in users_private is strictly owner/admin isolated and newsletter denies reads", () => {
  const privateBlock = rules.slice(rules.indexOf("match /users_private/"), rules.indexOf("match /tickets/"));
  assert.match(privateBlock, /allow get: if isValidId\(userId\) && \(isOwner\(userId\) \|\| isAdmin\(\)\);/);
  assert.match(privateBlock, /allow list: if false;/);

  const newsletterBlock = rules.slice(rules.indexOf("match /newsletter_subscribers/"), rules.indexOf("match /site_config/"));
  assert.match(newsletterBlock, /allow read, update, delete: if false;/);
});

test("Dirty Dozen invariants: ID validation, strict hasOnly keys, immutable createdAt, terminal ticket lock, appeal parent check", () => {
  assert.match(rules, /function isValidId\(id\)/);
  assert.match(rules, /id\.size\(\) <= 128/);
  assert.match(rules, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
  assert.match(rules, /existing\(\)\.situation != 'Resolved'/);
  assert.match(rules, /get\(\/databases\/\$\(database\)\/documents\/bans\/\$\(incoming\(\)\.banId\)\)\.data\.appealable == true/);
  assert.match(rules, /match \/audit_logs\/\{logId\}[\s\S]*allow update, delete: if false;/);
});

test("SiteConfig enforces valid siteTheme, siteAccentColor hex, and siteBackdrop values", () => {
  assert.match(rules, /'siteTheme'/);
  assert.match(rules, /'siteAccentColor'/);
  assert.match(rules, /'siteBackdrop'/);
  assert.match(rules, /data\.siteBackdrop in \['grid', 'ambient', 'solid'\]/);
});

test("Tickets, ban appeals, and audit logs permit Staff/Admin list access without opening scanning to regular users", () => {
  const ticketsBlock = rules.slice(rules.indexOf("match /tickets/"), rules.indexOf("match /bans/"));
  assert.match(
    ticketsBlock,
    /allow list: if isSignedIn\(\) && \(resource\.data\.authorId == request\.auth\.uid \|\| isStaff\(\)\);/
  );

  const appealsBlock = rules.slice(rules.indexOf("match /ban_appeals/"), rules.indexOf("match /newsletter_subscribers/"));
  assert.match(
    appealsBlock,
    /allow list: if isSignedIn\(\) && \(resource\.data\.authorId == request\.auth\.uid \|\| isStaff\(\)\);/
  );

  const auditBlock = rules.slice(rules.indexOf("match /audit_logs/"));
  assert.match(auditBlock, /allow list: if isStaff\(\);/);
});
