import type { LaminateCatalog } from '@prisma/client';
import type { ApiLaminate } from '@fmos/shared-types';
import {
  legacyLaminatePathToFileUrl,
  legacyLaminatePathToTextureUrl,
} from '@fmos/shared-constants';

export function mapLaminateToApi(
  row: LaminateCatalog,
  urlPrefix = '',
): ApiLaminate {
  const images = Array.isArray(row.images)
    ? (row.images as string[])
    : [];
  const imageUrls = images.map((p) => legacyLaminatePathToFileUrl(p, urlPrefix));
  const primaryImageUrl = legacyLaminatePathToFileUrl(row.primaryImagePath, urlPrefix);

  return {
    id: row.id,
    catalogSource: row.catalogSource,
    brand: row.brand,
    catalog: row.catalog,
    collection: row.collection,
    code: row.code,
    name: row.name,
    finishType: row.finishType,
    pageNumber: row.pageNumber,
    sourcePdf: row.sourcePdf,
    primaryImagePath: row.primaryImagePath,
    primaryImageUrl,
    textureUrl: legacyLaminatePathToTextureUrl(row.primaryImagePath, urlPrefix),
    images,
    imageUrls,
    materialType: row.materialType,
    status: row.status,
    metadata: (row.metadata as Record<string, unknown>) ?? {},
  };
}

/** Resolve legacy path or filename to on-disk filename. */
export function resolveLaminateFilename(pathOrFilename: string): string {
  const normalized = pathOrFilename.replace(/\\/g, '/');
  if (normalized.includes('/')) {
    return normalized.split('/').pop() ?? normalized;
  }
  return normalized;
}
