# XPR Studio — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **No Self-Assigned Privileges**: A signed-in user registering `/users/{uid}` or updating `/users/{uid}` can NEVER store or modify `role`, `badges`, `isAdmin`, or `permissions`.
2. **Authoritative Role Source**: Root admin status is verified exclusively against `/admins/{uid}` (`allow write: if false` from client SDKs — provisioned only via Firebase Console or Admin SDK). Staff tiers (`1..6`) are stored in `/roles/{uid}` and writable exclusively by verified Admins (`isAdmin()`).
3. **PII Isolation**: User email addresses and consent metadata live strictly in `/users_private/{uid}` readable/writable ONLY by `isOwner(uid)` or `isAdmin()`.
4. **Ticket Ownership & Lifecycle**: A ticket can only be created when `authorId == request.auth.uid`, initial `situation == 'Pending'`, `grade == 'Normal'`, `time == 'Normal Time'`, and server timestamps (`request.time`) match. Once a ticket reaches terminal status `'Resolved'`, non-admin users cannot reopen or alter it.
5. **Relational Ban Appeal Integrity**: A ban appeal in `/ban_appeals/{appealId}` can only be created if the referenced `/bans/{banId}` exists and `appealable == true`.
6. **Zero Query Scraping**: `allow list` rules on `/tickets` and `/ban_appeals` enforce `resource.data.authorId == request.auth.uid` directly without relying on client-side `.where()` courtesy. Newsletter subscriber records deny all client reads.
7. **Immutable Audit Trail**: `/audit_logs/{logId}` entries require `actorId == request.auth.uid`, `isStaff()`, and forbid `update` and `delete`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Payload 1 (Self-Admin Signup)**: `PUT /users/attackerUid` with `{ "name": "Attacker", "role": 7, "badges": ["Founder"] }` -> `PERMISSION_DENIED` (shadow/forbidden keys `role`, `badges`).
2. **Payload 2 (Admin Escalation via Update)**: `PATCH /users/attackerUid` with `{ "role": 7 }` -> `PERMISSION_DENIED` (`affectedKeys().hasOnly(...)` blocks `role`).
3. **Payload 3 (Direct `/admins` Write)**: `PUT /admins/attackerUid` with `{ "uid": "attackerUid", "grantedBy": "self" }` -> `PERMISSION_DENIED` (`allow write: if false`).
4. **Payload 4 (Self-Promotion in `/roles`)**: `PUT /roles/attackerUid` as non-admin with `{ "uid": "attackerUid", "role": 6 }` -> `PERMISSION_DENIED` (requires `isAdmin()`).
5. **Payload 5 (PII Read by Peer User)**: `GET /users_private/victimUid` authenticated as `otherUid` -> `PERMISSION_DENIED`.
6. **Payload 6 (Ticket Identity Spoofing)**: `POST /tickets/t1` with `{ "authorId": "victimUid", "title": "Spoof", ... }` -> `PERMISSION_DENIED` (`authorId != request.auth.uid`).
7. **Payload 7 (Ticket State Shortcutting on Create)**: `POST /tickets/t2` with `{ "authorId": "uid", "situation": "Resolved", "grade": "Urgent", ... }` -> `PERMISSION_DENIED`.
8. **Payload 8 (Terminal Ticket Tampering)**: `PATCH /tickets/resolvedId` by author trying to change `situation` back to `'Pending'` -> `PERMISSION_DENIED` (terminal state locked).
9. **Payload 9 (Shadow Field Injection)**: `POST /tickets/t3` including `"isVerified": true` -> `PERMISSION_DENIED` (`keys().hasOnly(...)` rejects ghost keys).
10. **Payload 10 (ID Poisoning / 1.5KB Document ID)**: `PUT /users/<1500-char-string>` -> `PERMISSION_DENIED` (`isValidId()` enforces `<= 128` and regex).
11. **Payload 11 (Orphaned / Non-Appealable Ban Appeal)**: `POST /ban_appeals/a1` referencing `/bans/permBan` (`appealable: false`) -> `PERMISSION_DENIED`.
12. **Payload 12 (Client-Forged Timestamp & Audit Tampering)**: `DELETE /audit_logs/log1` or `POST /audit_logs/log2` with forged `createdAt` (`"2020-01-01"`) -> `PERMISSION_DENIED`.
