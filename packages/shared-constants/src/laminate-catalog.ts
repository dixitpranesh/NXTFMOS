/** Legacy FMOS V2 laminate image path prefix in greenlam.json */
export const LEGACY_LAMINATE_PATH_PREFIX = 'assets/laminates/';

/** API route segment for serving laminate image files */
export const LAMINATE_FILES_ROUTE = '/v1/laminates/files';

export const LAMINATE_FINISH_TYPES = ['SHR', 'ECO', 'STR'] as const;
export type LaminateFinishType = (typeof LAMINATE_FINISH_TYPES)[number];

export const DEFAULT_LEGACY_LAMINATE_DATA_PATH =
  'C:\\xampp\\htdocs\\FMOSV2\\frontend\\data\\greenlam.json';

export const DEFAULT_LEGACY_LAMINATE_ASSETS_PATH =
  'C:\\xampp\\htdocs\\FMOSV2\\assets\\laminates';

/** Extract finish suffix from laminate code (e.g. "20107 SHR" → "SHR"). */
export function extractLaminateFinishType(code: string): string | null {
  const parts = code.trim().split(/\s+/);
  const last = parts[parts.length - 1]?.toUpperCase();
  if (!last) return null;
  return LAMINATE_FINISH_TYPES.includes(last as LaminateFinishType) ? last : null;
}

/** Resolve legacy path `assets/laminates/foo.webp` to API file URL. */
export function legacyLaminatePathToFileUrl(
  legacyPath: string,
  apiBase = '',
): string {
  const normalized = legacyPath.replace(/\\/g, '/');
  const filename = normalized.startsWith(LEGACY_LAMINATE_PATH_PREFIX)
    ? normalized.slice(LEGACY_LAMINATE_PATH_PREFIX.length)
    : normalized.split('/').pop() ?? normalized;
  const base = apiBase.replace(/\/$/, '');
  return `${base}${LAMINATE_FILES_ROUTE}/${encodeURIComponent(filename)}`;
}

/** Legacy catalogApi.js maps primary_image → texture_url; preserve that contract. */
export function legacyLaminatePathToTextureUrl(
  legacyPath: string,
  apiBase = '',
): string {
  return legacyLaminatePathToFileUrl(legacyPath, apiBase);
}
