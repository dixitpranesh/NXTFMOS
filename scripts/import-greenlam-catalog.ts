import { readFile, access, readdir, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { PrismaClient } from '@prisma/client';
import {
  DEFAULT_LEGACY_LAMINATE_ASSETS_PATH,
  DEFAULT_LEGACY_LAMINATE_DATA_PATH,
} from '@fmos/shared-constants';
import {
  loadGreenlamJson,
  resolveGreenlamPaths,
  toLaminateRecord,
  validateGreenlamCatalog,
} from './lib/greenlam-catalog.js';

const REPORT_PATH = join(process.cwd(), 'docs/migration/greenlam-validation-report.json');

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const skipValidation = process.argv.includes('--skip-validation');
  const { jsonPath, assetsPath } = resolveGreenlamPaths();

  console.log(`Source JSON: ${jsonPath}`);
  console.log(`Assets path: ${assetsPath}`);

  const report = await validateGreenlamCatalog(jsonPath, assetsPath);
  await mkdir(dirname(REPORT_PATH), { recursive: true });
  await writeFile(REPORT_PATH, JSON.stringify(report, null, 2), 'utf-8');
  console.log(`Validation report: ${REPORT_PATH}`);
  console.log(
    `Entries: ${report.summary.totalEntries} total, ${report.summary.validEntries} valid, ${report.summary.invalidEntries} invalid`,
  );

  if (report.summary.invalidEntries > 0) {
    console.warn('Invalid records found — see report for details');
    if (!skipValidation) {
      process.exitCode = 1;
      return;
    }
  }

  if (dryRun) {
    console.log('Dry run — no database changes');
    return;
  }

  const entries = await loadGreenlamJson(jsonPath);
  const prisma = new PrismaClient();

  try {
    let imported = 0;
    for (const entry of entries) {
      const record = toLaminateRecord(entry);
      await prisma.laminateCatalog.upsert({
        where: { id: record.id },
        create: record,
        update: {
          catalogSource: record.catalogSource,
          brand: record.brand,
          catalog: record.catalog,
          collection: record.collection,
          code: record.code,
          name: record.name,
          finishType: record.finishType,
          pageNumber: record.pageNumber,
          sourcePdf: record.sourcePdf,
          primaryImagePath: record.primaryImagePath,
          images: record.images,
          materialType: record.materialType,
          status: record.status,
          metadata: record.metadata,
        },
      });
      imported++;
    }
    console.log(`Imported ${imported} laminate catalog entries into laminate_catalog`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
