import { readFile, access, readdir } from 'node:fs/promises';
import { join, basename } from 'node:path';
import {
  DEFAULT_LEGACY_LAMINATE_ASSETS_PATH,
  DEFAULT_LEGACY_LAMINATE_DATA_PATH,
  extractLaminateFinishType,
  LEGACY_LAMINATE_PATH_PREFIX,
} from '@fmos/shared-constants';

export interface LegacyGreenlamEntry {
  id: string;
  brand: string;
  catalog: string;
  collection: string;
  code: string;
  name: string;
  page_number: number;
  source_pdf: string;
  images: string[];
  primary_image: string;
  material_type: string;
  status: string;
  [key: string]: unknown;
}

export interface GreenlamValidationReport {
  generatedAt: string;
  sourceJson: string;
  assetsPath: string;
  summary: {
    totalEntries: number;
    validEntries: number;
    invalidEntries: number;
    duplicateIds: number;
    missingImages: number;
    orphanImages: number;
    missingMetadata: number;
  };
  entries: Array<{
    id: string;
    code: string;
    name: string;
    valid: boolean;
    issues: string[];
  }>;
  duplicateIds: string[];
  missingImages: Array<{ id: string; path: string }>;
  orphanImages: string[];
  invalidRecords: Array<{ id: string; issues: string[] }>;
  schema: {
    fields: string[];
    finishTypes: string[];
    brands: string[];
    catalogs: string[];
  };
}

const REQUIRED_FIELDS = [
  'id',
  'brand',
  'catalog',
  'code',
  'name',
  'primary_image',
  'images',
  'material_type',
  'status',
] as const;

export function resolveGreenlamPaths(env: {
  LEGACY_LAMINATE_DATA_PATH?: string;
  LEGACY_LAMINATE_ASSETS_PATH?: string;
} = process.env as { LEGACY_LAMINATE_DATA_PATH?: string; LEGACY_LAMINATE_ASSETS_PATH?: string }) {
  return {
    jsonPath: env.LEGACY_LAMINATE_DATA_PATH ?? DEFAULT_LEGACY_LAMINATE_DATA_PATH,
    assetsPath: env.LEGACY_LAMINATE_ASSETS_PATH ?? DEFAULT_LEGACY_LAMINATE_ASSETS_PATH,
  };
}

export async function loadGreenlamJson(jsonPath: string): Promise<LegacyGreenlamEntry[]> {
  await access(jsonPath);
  const raw = await readFile(jsonPath, 'utf-8');
  const data = JSON.parse(raw) as unknown;
  if (!Array.isArray(data)) {
    throw new Error('greenlam.json must be a JSON array');
  }
  return data as LegacyGreenlamEntry[];
}

export function legacyPathToFilename(legacyPath: string): string {
  const normalized = legacyPath.replace(/\\/g, '/');
  if (normalized.startsWith(LEGACY_LAMINATE_PATH_PREFIX)) {
    return normalized.slice(LEGACY_LAMINATE_PATH_PREFIX.length);
  }
  return basename(normalized);
}

export function toLaminateRecord(entry: LegacyGreenlamEntry, catalogSource = 'greenlam') {
  const finishType = extractLaminateFinishType(entry.code);
  const knownKeys = new Set([
    'id',
    'brand',
    'catalog',
    'collection',
    'code',
    'name',
    'page_number',
    'source_pdf',
    'images',
    'primary_image',
    'material_type',
    'status',
  ]);
  const metadata: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(entry)) {
    if (!knownKeys.has(key)) metadata[key] = value;
  }

  return {
    id: entry.id,
    catalogSource,
    brand: entry.brand,
    catalog: entry.catalog,
    collection: entry.collection ?? '',
    code: entry.code,
    name: entry.name,
    finishType,
    pageNumber: entry.page_number ?? null,
    sourcePdf: entry.source_pdf ?? null,
    primaryImagePath: entry.primary_image,
    images: entry.images,
    materialType: entry.material_type ?? 'Laminate',
    status: entry.status ?? 'active',
    metadata,
  };
}

export async function validateGreenlamCatalog(
  jsonPath: string,
  assetsPath: string,
): Promise<GreenlamValidationReport> {
  const entries = await loadGreenlamJson(jsonPath);
  const assetFiles = new Set(
    (await readdir(assetsPath)).filter(
      (f) => f.endsWith('.webp') || f.endsWith('.jpg') || f.endsWith('.png'),
    ),
  );

  const idCounts = new Map<string, number>();
  for (const entry of entries) {
    idCounts.set(entry.id, (idCounts.get(entry.id) ?? 0) + 1);
  }
  const duplicateIds = [...idCounts.entries()].filter(([, c]) => c > 1).map(([id]) => id);

  const referencedFiles = new Set<string>();
  const missingImages: Array<{ id: string; path: string }> = [];
  const entryReports: GreenlamValidationReport['entries'] = [];
  const invalidRecords: Array<{ id: string; issues: string[] }> = [];
  let missingMetadataCount = 0;

  for (const entry of entries) {
    const issues: string[] = [];

    for (const field of REQUIRED_FIELDS) {
      const value = entry[field];
      if (value === undefined || value === null || value === '') {
        issues.push(`missing required field: ${field}`);
      }
    }

    if (!entry.images?.length) {
      issues.push('images array is empty');
    }

    if (entry.primary_image && !entry.images?.includes(entry.primary_image)) {
      issues.push('primary_image not in images array');
    }

    if (!entry.page_number && entry.page_number !== 0) {
      missingMetadataCount++;
    }
    if (!entry.source_pdf) {
      missingMetadataCount++;
    }
    if (!entry.collection) {
      missingMetadataCount++;
    }

    if (duplicateIds.includes(entry.id)) {
      issues.push('duplicate id');
    }

    for (const imgPath of entry.images ?? []) {
      const filename = legacyPathToFilename(imgPath);
      referencedFiles.add(filename);
      if (!assetFiles.has(filename)) {
        missingImages.push({ id: entry.id, path: imgPath });
        issues.push(`missing image file: ${filename}`);
      }
    }

    const valid = issues.filter((i) => !i.startsWith('missing optional')).length === 0;
    entryReports.push({
      id: entry.id,
      code: entry.code,
      name: entry.name,
      valid,
      issues,
    });
    if (!valid) {
      invalidRecords.push({ id: entry.id, issues });
    }
  }

  const orphanImages = [...assetFiles].filter((f) => !referencedFiles.has(f));

  const finishTypes = [...new Set(entries.map((e) => extractLaminateFinishType(e.code)).filter(Boolean))] as string[];
  const brands = [...new Set(entries.map((e) => e.brand))];
  const catalogs = [...new Set(entries.map((e) => e.catalog))];

  return {
    generatedAt: new Date().toISOString(),
    sourceJson: jsonPath,
    assetsPath,
    summary: {
      totalEntries: entries.length,
      validEntries: entryReports.filter((e) => e.valid).length,
      invalidEntries: invalidRecords.length,
      duplicateIds: duplicateIds.length,
      missingImages: missingImages.length,
      orphanImages: orphanImages.length,
      missingMetadata: missingMetadataCount,
    },
    entries: entryReports,
    duplicateIds,
    missingImages,
    orphanImages,
    invalidRecords,
    schema: {
      fields: [...REQUIRED_FIELDS, 'collection', 'page_number', 'source_pdf'],
      finishTypes,
      brands,
      catalogs,
    },
  };
}
