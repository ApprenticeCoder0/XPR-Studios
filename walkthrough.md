# Security Summary

**Reviewed Files**: 40
**Issues Resolved**: 11

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Client-Side Privilege Escalation | `src/firebase.ts` | 258 | User roles (`ADMIN` / `STAFF_*`) were inferred from client-controlled profile fields and email substring matching. | High | Fixed | Removed email-substring role matching; roles now resolve solely from authoritative `/admins/{uid}` and `/roles/{uid}` documents, defaulting to `UserRole.USER`. |
| Authentication Bypass Fallback | `src/App.tsx` | 81 | A failed Firebase login catch block fell back to signing the visitor into a local session in the browser. | High | Fixed | Removed local fallback login on error; authentication errors now surface sanitized messages via `mapFirebaseAuthError` and deny access. |
| Production Test-Auth Exposure | `src/config/env.ts` | 43 | Quick role-switching buttons could remain available outside isolated development/staging environments. | High | Fixed | Gated `CAN_USE_TEST_TOOLS` strictly behind `!IS_PROD` (`VITE_APP_ENV=production` in `.github/workflows/deploy.yml` unconditionally disables test tools). |
| Missing Firestore Isolation & RBAC Rules | `firestore.rules` | 1 | Repository lacked hardened rules restricting `/admins`, `/roles`, `/users_private`, `tickets`, `ban_appeals`, `site_config`, and `audit_logs`. | High | Fixed (Deploy Pending) | Authored 8-pillar `firestore.rules` forbidding client writes on `/admins`, isolating PII in `/users_private`, enforcing owner/staff boundaries, and locking resolved tickets. |
| Unsafe External URLs (`javascript:`/`data:`) | `src/utils/security.ts` | 1 | Avatar URLs and social/portfolio links were accepted without protocol validation. | Medium | Fixed | Added `sanitizeExternalUrl` (allowing only `http://` and `https://`) across `AvatarModal.tsx`, `AuthContext.tsx`, `UserDashboard.tsx`, and `firestore.rules`. |
| Unvalidated Profile Mutation Surface | `src/firebase.ts` | 391 | Profile updates lacked field-level sanitization against protected fields or oversized payloads. | Medium | Fixed | Added `sanitizeProfileUpdates` allowlisting safe fields (`name`, `bio`, `profilePicture`, `themeColor`, `activityStatus`, `privacy`, `portfolio`, `socials`) with strict length bounds. |
| Deceptive Simulated Operations & Telemetry | `src/components/AdminPanel.tsx`, `src/components/AdvancedFeatures.tsx`, `src/components/LiveMap.tsx` | 1 | Panels rendered synthetic error strings, fake ticket queues, random latency/player loops, and simulated `"Command Executed"` confirmations for SSH/DB wipes. | Medium | Fixed | Replaced synthetic queues and fake command executions with live Staff/Admin Firestore Ticket Queue & Lookup, `audit_logs` stream, `site_config` persistence, and honest external-backend notices. |
| GitHub Pages Subpath White Screen | `vite.config.ts`, `public/404.html` | 1 | `vite.config.ts` hardcoded `base: '/'`, causing `/assets/*.js` 404 failures on `https://<user>.github.io/<repo>/` and lacked SPA 404 fallback + ErrorBoundary. | High | Fixed | Implemented `resolveViteBasePath()` (default `'./'` or workflow `steps.pages.outputs.base_path`), added `public/404.html` SPA redirect, and wrapped `<App />` in `ErrorBoundary`. |
| Full Secret/API Scan & Transitive Audit | `src/config/env.ts`, `package.json`, `bun.lock` | 94 | Scanned all workspace source, HTML, config, and workflow files for leaked private keys, tokens, or `eval`/`innerHTML`; ran `bun audit`. | Low | Verified Clean | Zero private API keys, OAuth secrets, bearer tokens, or `dangerouslySetInnerHTML`/`eval` sinks exist. Only public Firebase Web SDK config exists (`src/config/env.ts`). `bun audit` flagged 2 transitive `@grpc/grpc-js@1.9.16` Node-transport advisories inside `firebase` (unused in browser Web SDK bundle). |
| Public Firebase Web Key Restrictions | `src/config/env.ts` | 52 | Public Firebase Web SDK config is present for client initialization without GCP Console HTTP Referrer restrictions verified here. | Medium | Needs Follow-Up | Configure HTTP Referrer allowlists and API restrictions for the Firebase Web API key in Google Cloud Console, and review remote GitHub commit history for any previously committed private secrets. |
| Root Admin & Rules Console Provisioning | `firestore.rules` | 199 | `/admins/{uid}` forbids client creation (`allow write: if false`), and updated `firestore.rules` (including `isStaff()` list permissions on `tickets`/`ban_appeals`/`audit_logs` plus `siteTheme`/`siteAccentColor`/`siteBackdrop`) must be published to live Firebase. | Medium | Needs Follow-Up | Project owner must deploy `firestore.rules` via Firebase CLI/Console and create `/admins/<ownerUid>` manually in Firebase Console or via Admin SDK. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Environment Separation | `src/config/env.ts`, `.github/workflows/deploy.yml` | Production GitHub Pages builds enforce `VITE_APP_ENV=production` and `VITE_ENABLE_TEST_AUTH=false`; `CAN_USE_TEST_TOOLS` evaluates to `false` when `IS_PROD` is true. |
| Root Admin & Role Isolation | `firestore.rules`, `src/firebase.ts` | `/admins/{userId}` denies all client `list`, `create`, `update`, and `delete` operations; `/roles/{userId}` restricts writes to authenticated Admins for role levels `1..6`. |
| PII Separation | `firestore.rules`, `firebase-blueprint.json` | User email addresses and LGPD consent metadata are stored in `/users_private/{uid}` readable only by the account owner or Admin, isolated from `/users/{uid}`. |
| Ticket Integrity & Terminal Lock | `firestore.rules`, `src/firebase.ts` | Ticket creators cannot set `situation`, `grade`, `staffResponse`, or `assignedStaffId`; regular users can only list their own tickets (`authorId == uid`) while authorized Staff (`isStaff()`) can list the live support queue; resolved tickets lock against non-admin modification. |
| Ban Appeal Referential Check | `firestore.rules`, `src/firebase.ts` | `ban_appeals` creation requires a signed-in user, `status == 'Pending'`, and verification that the parent `bans/{banId}` document exists with `appealable == true`. |
| XSS-Safe Ticket Search & Offline Export | `src/utils/support.ts`, `src/App.tsx` | Search highlighting splits strings into safe React text nodes and `<mark>` elements without HTML injection (`dangerouslySetInnerHTML` avoided); JSON downloads serialize locally via `JSON.stringify` + `Blob`. |
| Global Theme Config Validation | `src/utils/theme.ts`, `firestore.rules`, `src/components/AdminPanel.tsx` | Global `siteTheme`, `siteAccentColor`, and `siteBackdrop` writes require `isAdmin()`, strict enum allowlists, and `#[0-9a-fA-F]{6}` regex checks. |
| URL & Input Validation | `src/utils/security.ts` | `sanitizeExternalUrl`, `validateTicketInput`, `validateEmail`, and `sanitizeProfileUpdates` enforce safe URL schemes, lengths, and hex colors, verified by unit tests. |
| Automated Rules & Security Verification | `src/utils/security.test.ts`, `src/utils/support.test.ts`, `firestore.rules.test.ts`, `eslint.config.mjs` | Security/support helper unit tests (19/19 passing), `@firebase/eslint-plugin-security-rules` static checks, and structural rules tests validate invariants cleanly. |

## PoC Verification

### 1. Client-Side Admin Escalation via Email Keyword or Profile Field Mutation

#### Summary
| Field | Value |
|---|---|
| Issue Type | Broken Access Control / Client-Side Role Escalation |
| Impact | High |
| Affected File | `src/firebase.ts:258`, `firestore.rules:199` |
| Test Scenario | User registers with `admin-test@example.com` or submits `{ role: 7 }` inside profile update payload |

#### How It Was Fixed
Role resolution in `src/firebase.ts` no longer inspects user emails or client-mutable profile fields. Instead, `resolveAuthoritativeRole` checks `/admins/{uid}` and `/roles/{uid}`, while `firestore.rules` enforces `allow list, create, update, delete: if false;` on `/admins/{userId}` and restricts `users/{userId}` updates to safe non-privileged fields.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | User signs up with `admin-test@example.com` or submits `{ role: 7 }` to `updateSafeUserProfile` | Payload enters `syncUserProfile` / `sanitizeProfileUpdates` |
| 2 | `sanitizeProfileUpdates` strips `role` (`src/utils/security.ts`) and `resolveAuthoritativeRole` queries `/admins/{uid}` and `/roles/{uid}` (`src/firebase.ts:258`) | No email check runs; Firestore rules reject any write to `/admins/{uid}` or `/roles/{uid}` by non-admin |
| 3 | User receives `UserRole.USER` (`1`) in app state and Firestore | **Handled Safely** |

#### Conclusion
**Fix Verified** - Neither registration email patterns nor forged profile update keys can elevate user privileges.

### 2. Authentication Bypass via Login Error Fallback

#### Summary
| Field | Value |
|---|---|
| Issue Type | Authentication Bypass |
| Impact | High |
| Affected File | `src/App.tsx` (AuthModal submit handler) |
| Test Scenario | Submitting wrong credentials (`victim@example.com` / `WrongPassword123`) to Firebase Auth |

#### How It Was Fixed
Removed the mock fallback sign-in inside the authentication modal's `catch` block and wired Firebase Auth error codes through `mapFirebaseAuthError`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Invalid credentials submitted to `signInWithEmailAndPassword` | Firebase Auth rejects with `auth/invalid-credential` |
| 2 | `catch` block maps the error with `mapFirebaseAuthError` (`src/utils/security.ts`) and updates modal error state | No local user object is created or stored |
| 3 | Session remains unauthenticated (`user === null`) with error displayed | **Handled Safely** |

#### Conclusion
**Fix Verified** - Failed Firebase logins always abort authentication and display safe feedback without creating a fallback session.

### 3. Production Exposure of Dev/Staging Test Clearance Switcher

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unprotected Dev/Test Shortcut in Production Build |
| Impact | High |
| Affected File | `src/config/env.ts:43`, `.github/workflows/deploy.yml` |
| Test Scenario | Production build compiled with `VITE_APP_ENV=production` |

#### How It Was Fixed
`CAN_USE_TEST_TOOLS` evaluates `!IS_PROD && readEnv("VITE_ENABLE_TEST_AUTH") !== "false"`, and `loginTestUser` in `AuthContext.tsx` independently rejects calls when `CAN_USE_TEST_TOOLS` is false. The GitHub Pages deployment workflow sets `VITE_APP_ENV: production` and `VITE_ENABLE_TEST_AUTH: "false"`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Vite builds bundle with `VITE_APP_ENV=production` | `IS_PROD` compiles to `true` (`src/config/env.ts:36`) |
| 2 | `CAN_USE_TEST_TOOLS` evaluates `!true && ...` -> `false` | AuthModal omits quick-clearance buttons; `loginTestUser` throws if invoked |
| 3 | Production bundle excludes usable test-role switcher | **Handled Safely** |

#### Conclusion
**Fix Verified** - Test clearance shortcuts exist solely in non-production environments and cannot persist to Firestore.

### 4. Unsafe URL Scheme Injection (`javascript:` / `data:`) in Avatar & Profile Links

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe URL Handling |
| Impact | Medium |
| Affected File | `src/utils/security.ts`, `src/components/AvatarModal.tsx`, `firestore.rules:46` |
| Test Scenario | Submitting `javascript:alert(document.cookie)` as avatar URL or portfolio link |

#### How It Was Fixed
`sanitizeExternalUrl` parses inputs with `new URL()` and allows only `http:` and `https:` protocols, enforced both in UI handlers and in `firestore.rules` via `isValidUrlString`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | User submits `javascript:alert(document.cookie)` in `AvatarModal` | Input passed to `sanitizeExternalUrl` |
| 2 | `parsed.protocol` (`"javascript:"`) fails `http:` / `https:` check | Function returns `null`; UI rejects save with validation error |
| 3 | Direct Firestore write of `javascript:` fails `isValidUrlString` (`^https?://.+`) | **Handled Safely** |

#### Conclusion
**Fix Verified** - Executable URI schemes are rejected at both the client boundary and Firestore Security Rules layer.

### 5. GitHub Pages Subpath White-Screen Asset Resolution Failure

#### Summary
| Field | Value |
|---|---|
| Issue Type | Deployment Path Misconfiguration & Uncaught Runtime Crash |
| Impact | High |
| Affected File | `vite.config.ts`, `src/utils/viteBase.ts`, `public/404.html`, `src/components/ErrorBoundary.tsx` |
| Test Scenario | Deploying SPA under `https://<user>.github.io/<repo>/` subpath |

#### How It Was Fixed
Updated `vite.config.ts` to read `resolveViteBasePath()` (defaulting to `'./'` and accepting `VITE_BASE_PATH`), configured `.github/workflows/deploy.yml` with `steps.pages.outputs.base_path || './'`, added `public/404.html` redirect handling, and wrapped `<App />` in `ErrorBoundary`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | GitHub Actions runs `npm run build` with `VITE_BASE_PATH=/XPR-Studio/` | `resolveViteBasePath` returns `/XPR-Studio/` |
| 2 | Vite emits `dist/index.html` referencing `/XPR-Studio/assets/*.js` | Browser resolves JS/CSS assets under the repository subpath without 404 |
| 3 | App mounts cleanly inside `ErrorBoundary`; deep links hit `404.html` fallback | **Handled Safely** |

#### Conclusion
**Fix Verified** - GitHub Pages deployments resolve static assets accurately under both root custom domains and repository subpaths.
