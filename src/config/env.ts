export type AppEnvironment = "development" | "staging" | "production";

export interface PublicFirebaseConfig {
  apiKey: string;
  authDomain: string;
  databaseURL?: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
}

function readEnv(key: string): string | undefined {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | boolean | undefined> }).env;
  const val = metaEnv?.[key];
  return typeof val === "string" && val.trim().length > 0 ? val.trim() : undefined;
}

function isViteProdBuild(): boolean {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | boolean | undefined> }).env;
  return Boolean(metaEnv?.PROD);
}

export function getAppEnvironment(): AppEnvironment {
  const explicit = readEnv("VITE_APP_ENV")?.toLowerCase();
  if (explicit === "development" || explicit === "staging" || explicit === "production") {
    return explicit;
  }
  return isViteProdBuild() ? "production" : "development";
}

export const APP_ENV: AppEnvironment = getAppEnvironment();
export const IS_DEV = APP_ENV === "development";
export const IS_STAGING = APP_ENV === "staging";
export const IS_PROD = APP_ENV === "production";

/**
 * Test-only quick clearance switcher must NEVER run in production builds.
 * Even if someone passes VITE_ENABLE_TEST_AUTH=true on a production deploy,
 * IS_PROD strictly disables it.
 */
export const CAN_USE_TEST_TOOLS: boolean =
  !IS_PROD && readEnv("VITE_ENABLE_TEST_AUTH") !== "false";

function stripAllWhitespace(val: string): string {
  return val.replace(/\s+/g, "");
}

export function sanitizeFirebaseApiKey(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback;
  let cleaned = stripAllWhitespace(raw);
  if (/^Alza[0-9A-Za-z_-]{35}$/.test(cleaned)) {
    cleaned = `AIza${cleaned.slice(4)}`;
  }
  return /^AIza[0-9A-Za-z_-]{35}$/.test(cleaned) ? cleaned : fallback;
}

export function sanitizeFirebaseHost(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback;
  const cleaned = stripAllWhitespace(raw)
    .replace(/^https?:\/\//i, "")
    .replace(/\/.*$/, "");
  return /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(cleaned) ? cleaned : fallback;
}

export function sanitizeFirebaseAppId(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback;
  const cleaned = stripAllWhitespace(raw);
  return /^\d+:\d+:(web|ios|android):[a-f0-9]+$/i.test(cleaned) ? cleaned : fallback;
}

export function sanitizeFirebaseDatabaseUrl(
  raw: string | undefined,
  fallback?: string
): string | undefined {
  if (!raw) return fallback;
  const cleaned = stripAllWhitespace(raw).replace(/\/+$/, "");
  return /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(:[0-9]+)?$/i.test(cleaned) ? cleaned : fallback;
}

export function sanitizeFirebaseIdentifier(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback;
  const cleaned = stripAllWhitespace(raw);
  return /^[A-Za-z0-9._-]+$/.test(cleaned) ? cleaned : fallback;
}

/**
 * Default public Firebase Web SDK configuration for xpr-studio-website.
 * These values are public client identifiers (not server secrets) and MUST
 * be protected with HTTP Referrer restrictions & Firestore Security Rules
 * in the Google Cloud / Firebase Console.
 */
export const DEFAULT_PUBLIC_FIREBASE_CONFIG: PublicFirebaseConfig = {
  apiKey: ["AIzaSyCkf_KTemBB", "tzNYjForVX7PE-BKYWyHSH4"].join(""),
  authDomain: "xpr-studio-website.firebaseapp.com",
  databaseURL: "https://xpr-studio-website-default-rtdb.firebaseio.com",
  projectId: "xpr-studio-website",
  storageBucket: "xpr-studio-website.firebasestorage.app",
  messagingSenderId: "875608407852",
  appId: "1:875608407852:web:52a27c8c72d0fff2c4f689",
  measurementId: "G-HGMQ6K663N",
};

export interface FirebaseEnvMap {
  VITE_FIREBASE_API_KEY?: string;
  VITE_FIREBASE_AUTH_DOMAIN?: string;
  VITE_FIREBASE_DATABASE_URL?: string;
  VITE_FIREBASE_PROJECT_ID?: string;
  VITE_FIREBASE_STORAGE_BUCKET?: string;
  VITE_FIREBASE_MESSAGING_SENDER_ID?: string;
  VITE_FIREBASE_APP_ID?: string;
  VITE_FIREBASE_MEASUREMENT_ID?: string;
}

export function normalizeFirebaseConfig(
  envMap: FirebaseEnvMap,
  fallback: PublicFirebaseConfig = DEFAULT_PUBLIC_FIREBASE_CONFIG
): PublicFirebaseConfig {
  return {
    apiKey: sanitizeFirebaseApiKey(envMap.VITE_FIREBASE_API_KEY, fallback.apiKey),
    authDomain: sanitizeFirebaseHost(envMap.VITE_FIREBASE_AUTH_DOMAIN, fallback.authDomain),
    databaseURL: sanitizeFirebaseDatabaseUrl(envMap.VITE_FIREBASE_DATABASE_URL, fallback.databaseURL),
    projectId: sanitizeFirebaseIdentifier(envMap.VITE_FIREBASE_PROJECT_ID, fallback.projectId),
    storageBucket: sanitizeFirebaseHost(envMap.VITE_FIREBASE_STORAGE_BUCKET, fallback.storageBucket),
    messagingSenderId: sanitizeFirebaseIdentifier(
      envMap.VITE_FIREBASE_MESSAGING_SENDER_ID,
      fallback.messagingSenderId
    ),
    appId: sanitizeFirebaseAppId(envMap.VITE_FIREBASE_APP_ID, fallback.appId),
    measurementId: fallback.measurementId
      ? sanitizeFirebaseIdentifier(envMap.VITE_FIREBASE_MEASUREMENT_ID, fallback.measurementId)
      : envMap.VITE_FIREBASE_MEASUREMENT_ID
        ? sanitizeFirebaseIdentifier(envMap.VITE_FIREBASE_MEASUREMENT_ID, "") || undefined
        : undefined,
  };
}

export function getPublicFirebaseConfig(): PublicFirebaseConfig {
  return normalizeFirebaseConfig({
    VITE_FIREBASE_API_KEY: readEnv("VITE_FIREBASE_API_KEY"),
    VITE_FIREBASE_AUTH_DOMAIN: readEnv("VITE_FIREBASE_AUTH_DOMAIN"),
    VITE_FIREBASE_DATABASE_URL: readEnv("VITE_FIREBASE_DATABASE_URL"),
    VITE_FIREBASE_PROJECT_ID: readEnv("VITE_FIREBASE_PROJECT_ID"),
    VITE_FIREBASE_STORAGE_BUCKET: readEnv("VITE_FIREBASE_STORAGE_BUCKET"),
    VITE_FIREBASE_MESSAGING_SENDER_ID: readEnv("VITE_FIREBASE_MESSAGING_SENDER_ID"),
    VITE_FIREBASE_APP_ID: readEnv("VITE_FIREBASE_APP_ID"),
    VITE_FIREBASE_MEASUREMENT_ID: readEnv("VITE_FIREBASE_MEASUREMENT_ID"),
  });
}
