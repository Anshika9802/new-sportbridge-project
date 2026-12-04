export function resolveAssetUrl(src?: string): string | undefined {
  if (!src) return undefined;
  const trimmed = src.trim();
  if (!trimmed) return undefined;

  // Normalize unbundled /src/assets/... paths (including those saved inside Firestore)
  // so they resolve relative to Vite BASE_URL on both root servers and GitHub Pages subpaths.
  if (trimmed.startsWith('/src/assets/')) {
    const base = import.meta.env.BASE_URL || './';
    const normalizedBase = base.endsWith('/') ? base : `${base}/`;
    return `${normalizedBase}${trimmed.slice(1)}`;
  }

  return trimmed;
}
