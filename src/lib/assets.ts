/**
 * URL for a stored asset path. The site's own images start with "/" and are used as-is;
 * uploaded files are relative paths served by the /media route.
 */
export function publicAssetUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("/") || /^https?:/.test(path)) return path;
  return `/media/${path}`;
}
