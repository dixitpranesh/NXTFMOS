/**
 * Validate legacy Greenlam catalog (read-only sources).
 *
 * Usage:
 *   npx tsx scripts/validate-greenlam-catalog.ts
 */
import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { resolveGreenlamPaths, validateGreenlamCatalog } from './lib/greenlam-catalog.js';

const REPORT_PATH = join(process.cwd(), 'docs/migration/greenlam-validation-report.json');

async function main() {
  const { jsonPath, assetsPath } = resolveGreenlamPaths();
  const report = await validateGreenlamCatalog(jsonPath, assetsPath);

  await mkdir(dirname(REPORT_PATH), { recursive: true });
  await writeFile(REPORT_PATH, JSON.stringify(report, null, 2), 'utf-8');

  console.log(`Validation report written to ${REPORT_PATH}`);
  console.log(JSON.stringify(report.summary, null, 2));

  if (report.summary.invalidEntries > 0 || report.summary.duplicateIds > 0) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
