/**
 * Resolves the Vite `base` configuration for local dev, root custom domains,
 * and GitHub Pages subpath deployments (e.g. /XPR-Studio/).
 *
 * Defaults to './' so bundled ES modules and stylesheets resolve relatively
 * without returning 404s when hosted under a repository subpath.
 */
export function resolveViteBasePath(envBase?: string): string {
  if (!envBase || !envBase.trim()) {
    return "./";
  }

  let normalized = envBase.trim();
  if (normalized === "." || normalized === "./") {
    return "./";
  }

  if (!normalized.startsWith("/")) {
    normalized = `/${normalized}`;
  }
  if (!normalized.endsWith("/")) {
    normalized = `${normalized}/`;
  }
  return normalized;
}
