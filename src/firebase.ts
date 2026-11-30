import { initializeApp, getApps, getApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import {
  getFirestore,
  collection,
  addDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  doc,
  updateDoc,
  getDoc,
  getDocFromServer,
  setDoc,
  deleteDoc,
  limit,
  Timestamp,
} from "firebase/firestore";
import {
  getAuth,
  deleteUser,
  sendEmailVerification,
  User as FirebaseUser,
} from "firebase/auth";
import {
  Ticket,
  User,
  TicketSituation,
  TicketGrade,
  TicketTime,
  UserRole,
  BanRecord,
  SiteConfig,
  AuditLogRecord,
} from "./types";
import { getPublicFirebaseConfig } from "./config/env";
import { sanitizeProfileUpdates, validateEmail, validateTicketInput } from "./utils/security";
import { isValidBackdropStyle, isValidThemeId, sanitizeHexColor } from "./utils/theme";

export const firebaseConfig = getPublicFirebaseConfig();

// Initialize Firebase App safely
export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Safe Analytics initialization (only in browser environments where supported)
export let analytics: ReturnType<typeof getAnalytics> | null = null;
if (typeof window !== "undefined" && firebaseConfig.measurementId) {
  isSupported()
    .then((supported) => {
      if (supported) {
        analytics = getAnalytics(app);
      }
    })
    .catch(() => {});
}

// ---------------------------------------------------------------------------
// FIRESTORE CONNECTION CHECK & STRUCTURED ERROR HANDLING
// ---------------------------------------------------------------------------

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, "site_config", "public_settings"));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.warn(
        "Firestore connectivity check: client appears offline or Cloud Firestore API is not yet enabled for project",
        firebaseConfig.projectId
      );
    }
    return false;
  }
}

if (typeof window !== "undefined") {
  void testFirestoreConnection();
}

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === "string") {
    return val;
  }
  return new Date().toISOString();
}

// ---------------------------------------------------------------------------
// TICKET SERVICES (Firestore)
// ---------------------------------------------------------------------------

export const createTicket = async (input: {
  title: string;
  description: string;
  category: string;
  authorId: string;
}): Promise<string> => {
  const validated = validateTicketInput(input);
  if (!validated.valid || "error" in validated) {
    throw new Error("error" in validated ? validated.error : "Invalid ticket input.");
  }
  if (!auth.currentUser || auth.currentUser.uid !== input.authorId) {
    throw new Error("You must be signed in with a valid Firebase account to open a ticket.");
  }

  const path = "tickets";
  try {
    const docRef = await addDoc(collection(db, path), {
      title: validated.normalized.title,
      description: validated.normalized.description,
      category: validated.normalized.category,
      authorId: auth.currentUser.uid,
      situation: TicketSituation.PENDING,
      grade: TicketGrade.NORMAL,
      time: TicketTime.NORMAL_TIME,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

function mapTicketDoc(id: string, data: Record<string, unknown>): Ticket {
  return {
    id,
    title: String(data.title || "Untitled Ticket"),
    description: String(data.description || ""),
    authorId: String(data.authorId || ""),
    category: String(data.category || "General support"),
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
    situation: (data.situation as TicketSituation) || TicketSituation.PENDING,
    grade: (data.grade as TicketGrade) || TicketGrade.NORMAL,
    time: (data.time as TicketTime) || TicketTime.NORMAL_TIME,
    staffResponse: data.staffResponse ? String(data.staffResponse) : undefined,
    assignedStaffId: data.assignedStaffId ? String(data.assignedStaffId) : undefined,
  };
}

export const subscribeToMyTickets = (
  authorId: string,
  callback: (tickets: Ticket[]) => void,
  onError?: (err: Error) => void
) => {
  const path = "tickets";
  try {
    // Query on single-field authorId index to avoid requiring a composite index
    // in newly provisioned Firestore databases, then sort newest-first on client.
    const q = query(
      collection(db, path),
      where("authorId", "==", authorId),
      limit(100)
    );
    return onSnapshot(
      q,
      (snapshot) => {
        const tickets = snapshot.docs.map((docSnap) =>
          mapTicketDoc(docSnap.id, docSnap.data())
        );
        tickets.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        callback(tickets);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (wrapped) {
          onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );
  } catch (error) {
    onError?.(error instanceof Error ? error : new Error(String(error)));
    return () => {};
  }
};

export const subscribeToStaffTickets = (
  callback: (tickets: Ticket[]) => void,
  onError?: (err: Error) => void
) => {
  const path = "tickets";
  try {
    const q = query(collection(db, path), limit(100));
    return onSnapshot(
      q,
      (snapshot) => {
        const tickets = snapshot.docs.map((docSnap) =>
          mapTicketDoc(docSnap.id, docSnap.data())
        );
        tickets.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        callback(tickets);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (wrapped) {
          onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );
  } catch (error) {
    onError?.(error instanceof Error ? error : new Error(String(error)));
    return () => {};
  }
};

export const updateTicketStatus = async (
  ticketId: string,
  updates: {
    situation?: TicketSituation;
    grade?: TicketGrade;
    time?: TicketTime;
    staffResponse?: string;
    assignedStaffId?: string;
  }
) => {
  const path = `tickets/${ticketId}`;
  try {
    const ticketRef = doc(db, "tickets", ticketId);
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.situation) payload.situation = updates.situation;
    if (updates.grade) payload.grade = updates.grade;
    if (updates.time) payload.time = updates.time;
    if (typeof updates.staffResponse === "string") payload.staffResponse = updates.staffResponse.trim().slice(0, 2000);
    if (typeof updates.assignedStaffId === "string") payload.assignedStaffId = updates.assignedStaffId;
    await updateDoc(ticketRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
};

export const fetchTicketById = async (ticketId: string): Promise<Ticket | null> => {
  const cleanId = ticketId.trim();
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(cleanId)) {
    throw new Error("Invalid Ticket ID format.");
  }
  const path = `tickets/${cleanId}`;
  try {
    const snap = await getDoc(doc(db, "tickets", cleanId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      id: snap.id,
      title: String(data.title || "Untitled Ticket"),
      description: String(data.description || ""),
      authorId: String(data.authorId || ""),
      category: String(data.category || "General support"),
      createdAt: timestampToIso(data.createdAt),
      updatedAt: timestampToIso(data.updatedAt),
      situation: (data.situation as TicketSituation) || TicketSituation.PENDING,
      grade: (data.grade as TicketGrade) || TicketGrade.NORMAL,
      time: (data.time as TicketTime) || TicketTime.NORMAL_TIME,
      staffResponse: data.staffResponse ? String(data.staffResponse) : undefined,
      assignedStaffId: data.assignedStaffId ? String(data.assignedStaffId) : undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
};

// ---------------------------------------------------------------------------
// USER PROFILE & AUTHORITATIVE RBAC SERVICES
// ---------------------------------------------------------------------------

async function resolveAuthoritativeRole(uid: string): Promise<UserRole> {
  try {
    const adminSnap = await getDoc(doc(db, "admins", uid));
    if (adminSnap.exists()) {
      return UserRole.ADMIN;
    }
  } catch {
    // Non-admin or rules not yet deployed: safely remain least-privilege
  }

  try {
    const roleSnap = await getDoc(doc(db, "roles", uid));
    if (roleSnap.exists()) {
      const assignedRole = roleSnap.data()?.role;
      if (typeof assignedRole === "number" && assignedRole >= UserRole.USER && assignedRole <= UserRole.STAFF_HEAD) {
        return assignedRole as UserRole;
      }
    }
  } catch {
    // Default least privilege
  }

  return UserRole.USER;
}

export const syncUserProfile = async (firebaseUser: FirebaseUser): Promise<User> => {
  const uid = firebaseUser.uid;
  const userRef = doc(db, "users", uid);
  const privateRef = doc(db, "users_private", uid);
  const role = await resolveAuthoritativeRole(uid);
  const fallbackName = firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "Player";

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      // Ensure isolated PII doc exists for existing accounts
      try {
        const privSnap = await getDoc(privateRef);
        if (!privSnap.exists() && firebaseUser.email) {
          await setDoc(privateRef, {
            uid,
            email: firebaseUser.email,
            lgpdConsent: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch {
        // Non-blocking if legacy rules are active
      }

      return {
        id: uid,
        name: String(data.name || fallbackName),
        email: firebaseUser.email || "",
        emailVerified: firebaseUser.emailVerified,
        role,
        profilePicture: typeof data.profilePicture === "string" ? data.profilePicture : firebaseUser.photoURL || undefined,
        bio: typeof data.bio === "string" ? data.bio : undefined,
        themeColor: typeof data.themeColor === "string" ? data.themeColor : "#D4AF37",
        activityStatus: typeof data.activityStatus === "boolean" ? data.activityStatus : true,
        privacy: data.privacy || {
          isPublic: true,
          showPortfolio: true,
          showStats: true,
          showBadges: true,
        },
        portfolio: Array.isArray(data.portfolio) ? data.portfolio : [],
        socials: Array.isArray(data.socials) ? data.socials : [],
        badges: ["Recruit"],
      };
    }

    // Create least-privilege user profile without role or email PII
    const initialProfile = {
      name: fallbackName.slice(0, 64),
      bio: "Cadet of the Walls",
      profilePicture: firebaseUser.photoURL || null,
      themeColor: "#D4AF37",
      activityStatus: true,
      privacy: {
        isPublic: true,
        showPortfolio: true,
        showStats: true,
        showBadges: true,
      },
      portfolio: [],
      socials: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(userRef, initialProfile);

    if (firebaseUser.email) {
      await setDoc(privateRef, {
        uid,
        email: firebaseUser.email,
        lgpdConsent: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    return {
      id: uid,
      name: initialProfile.name,
      email: firebaseUser.email || "",
      emailVerified: firebaseUser.emailVerified,
      role,
      profilePicture: initialProfile.profilePicture || undefined,
      bio: initialProfile.bio,
      themeColor: initialProfile.themeColor,
      activityStatus: true,
      privacy: initialProfile.privacy,
      portfolio: [],
      socials: [],
      badges: ["Recruit"],
    };
  } catch (error) {
    console.warn("Firestore user sync warning:", error);
    return {
      id: uid,
      name: fallbackName,
      email: firebaseUser.email || "",
      emailVerified: firebaseUser.emailVerified,
      role,
      profilePicture: firebaseUser.photoURL || undefined,
    };
  }
};

export const updateSafeUserProfile = async (
  uid: string,
  updates: Record<string, unknown>
): Promise<Record<string, unknown>> => {
  const sanitized = sanitizeProfileUpdates(updates);
  if (Object.keys(sanitized).length === 0) {
    if (Object.keys(updates).length > 0) {
      throw new Error("No valid profile fields to update. Check display name length (min 2 chars) or URL format.");
    }
    return {};
  }

  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, "users", uid), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
    return sanitized;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
};

export const resendVerificationEmail = async (): Promise<void> => {
  if (!auth.currentUser) {
    throw new Error("No authenticated user session.");
  }
  await sendEmailVerification(auth.currentUser);
};

export const deleteCurrentUserAccount = async (): Promise<void> => {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error("You must sign in with Firebase before deleting your account.");
  }

  const uid = currentUser.uid;
  try {
    await deleteDoc(doc(db, "users_private", uid));
  } catch {
    // Continue to delete main profile & auth user
  }
  try {
    await deleteDoc(doc(db, "users", uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
  await deleteUser(currentUser);
};

// ---------------------------------------------------------------------------
// NEWSLETTER, BANS, SITE CONFIG & AUDIT SERVICES
// ---------------------------------------------------------------------------

export const subscribeToNewsletter = async (email: string): Promise<void> => {
  const cleanEmail = email.trim().toLowerCase();
  if (!validateEmail(cleanEmail)) {
    throw new Error("Please enter a valid email address.");
  }
  const path = "newsletter_subscribers";
  try {
    await addDoc(collection(db, path), {
      email: cleanEmail,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const subscribeToBans = (
  callback: (bans: BanRecord[]) => void,
  onError?: (err: Error) => void
) => {
  const path = "bans";
  try {
    const q = query(collection(db, path), limit(50));
    return onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            username: String(data.username || "Unknown"),
            reason: String(data.reason || "Policy violation"),
            date: String(data.date || ""),
            status: (data.status as BanRecord["status"]) || "Active",
            appealable: Boolean(data.appealable),
            issuedBy: String(data.issuedBy || "Staff"),
          };
        });
        list.sort((a, b) => b.date.localeCompare(a.date));
        callback(list);
      },
      (error) => {
        onError?.(error instanceof Error ? error : new Error(String(error)));
      }
    );
  } catch (error) {
    onError?.(error instanceof Error ? error : new Error(String(error)));
    return () => {};
  }
};

export const submitBanAppeal = async (input: {
  banId: string;
  username: string;
  statement: string;
}): Promise<string> => {
  if (!auth.currentUser) {
    throw new Error("You must sign in with Firebase to submit a ban appeal.");
  }
  const statement = input.statement.trim();
  if (statement.length < 10 || statement.length > 2000) {
    throw new Error("Appeal statement must be between 10 and 2000 characters.");
  }
  const path = "ban_appeals";
  try {
    const ref = await addDoc(collection(db, path), {
      banId: input.banId,
      authorId: auth.currentUser.uid,
      username: input.username.trim().slice(0, 64),
      statement,
      status: "Pending",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

function parseSiteConfigDoc(data: Record<string, unknown>): SiteConfig {
  return {
    maintenanceMode: Boolean(data.maintenanceMode),
    maxPlayers: Number(data.maxPlayers || 1000),
    globalMultiplier: Number(data.globalMultiplier || 1.0),
    serverLocked: Boolean(data.serverLocked),
    whitelistEnforced: Boolean(data.whitelistEnforced),
    globalChatMute: Boolean(data.globalChatMute),
    siteTheme: isValidThemeId(data.siteTheme) ? data.siteTheme : "obsidian",
    siteAccentColor: sanitizeHexColor(data.siteAccentColor),
    siteBackdrop: isValidBackdropStyle(data.siteBackdrop) ? data.siteBackdrop : "grid",
  };
}

export const fetchSiteConfig = async (): Promise<SiteConfig | null> => {
  try {
    const snap = await getDoc(doc(db, "site_config", "public_settings"));
    if (!snap.exists()) return null;
    return parseSiteConfigDoc(snap.data());
  } catch {
    return null;
  }
};

export const subscribeToSiteConfig = (
  callback: (config: SiteConfig | null) => void,
  onError?: (err: Error) => void
) => {
  try {
    return onSnapshot(
      doc(db, "site_config", "public_settings"),
      (snap) => {
        if (!snap.exists()) {
          callback(null);
          return;
        }
        callback(parseSiteConfigDoc(snap.data()));
      },
      (error) => {
        onError?.(error instanceof Error ? error : new Error(String(error)));
      }
    );
  } catch (error) {
    onError?.(error instanceof Error ? error : new Error(String(error)));
    return () => {};
  }
};

export const saveSiteConfig = async (config: SiteConfig): Promise<void> => {
  if (!auth.currentUser) {
    throw new Error("Administrator Firebase session required.");
  }
  const path = "site_config/public_settings";
  try {
    const validTheme = isValidThemeId(config.siteTheme) ? config.siteTheme : "obsidian";
    const validAccent = sanitizeHexColor(config.siteAccentColor) ?? null;
    const validBackdrop = isValidBackdropStyle(config.siteBackdrop) ? config.siteBackdrop : "grid";

    await setDoc(
      doc(db, "site_config", "public_settings"),
      {
        maintenanceMode: Boolean(config.maintenanceMode),
        maxPlayers: Math.max(1, Math.min(100000, Math.floor(config.maxPlayers))),
        globalMultiplier: Math.max(0.1, Math.min(20, Number(config.globalMultiplier))),
        serverLocked: Boolean(config.serverLocked),
        whitelistEnforced: Boolean(config.whitelistEnforced),
        globalChatMute: Boolean(config.globalChatMute),
        siteTheme: validTheme,
        siteAccentColor: validAccent,
        siteBackdrop: validBackdrop,
        updatedBy: auth.currentUser.uid,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

export const assignStaffRole = async (
  targetUid: string,
  role: UserRole
): Promise<void> => {
  if (!auth.currentUser) {
    throw new Error("Administrator Firebase session required.");
  }
  if (role < UserRole.USER || role > UserRole.STAFF_HEAD) {
    throw new Error("Role assignment via client is restricted to levels 1-6. Root Admin must be provisioned via Firebase Console or Admin SDK.");
  }
  const cleanUid = targetUid.trim();
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(cleanUid)) {
    throw new Error("Invalid target Firebase UID format.");
  }
  const path = `roles/${cleanUid}`;
  try {
    await setDoc(doc(db, "roles", cleanUid), {
      uid: cleanUid,
      role,
      assignedBy: auth.currentUser.uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

export const recordAuditLog = async (entry: {
  actorName: string;
  action: string;
  target: string;
  details: string;
}): Promise<void> => {
  if (!auth.currentUser) return;
  const path = "audit_logs";
  try {
    await addDoc(collection(db, path), {
      actorId: auth.currentUser.uid,
      actorName: entry.actorName.slice(0, 64),
      action: entry.action.slice(0, 64),
      target: entry.target.slice(0, 128),
      details: entry.details.slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const subscribeToAuditLogs = (
  callback: (logs: AuditLogRecord[]) => void,
  onError?: (err: Error) => void
) => {
  const path = "audit_logs";
  try {
    const q = query(collection(db, path), limit(50));
    return onSnapshot(
      q,
      (snapshot) => {
        const logs = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            actorId: String(data.actorId || ""),
            actorName: String(data.actorName || "Staff"),
            action: String(data.action || "ACTION"),
            target: String(data.target || ""),
            details: String(data.details || ""),
            createdAt: timestampToIso(data.createdAt),
          };
        });
        logs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        callback(logs);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (wrapped) {
          onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );
  } catch (error) {
    onError?.(error instanceof Error ? error : new Error(String(error)));
    return () => {};
  }
};
