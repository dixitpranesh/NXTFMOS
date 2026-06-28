/**
 * Bootstrap a local dev / platform super-user with a full Owner organization.
 *
 * Usage:
 *   DEV_USER_EMAIL=you@example.com DEV_USER_PASSWORD='secret' npx tsx scripts/create-dev-user.ts
 *
 * Optional: DEV_ORG_NAME, DEV_SUPER_USER=true|false (default true)
 */
import { config } from 'dotenv';
import { resolve } from 'node:path';
import * as argon2 from 'argon2';
import { PrismaClient } from '@prisma/client';

config({ path: resolve(process.cwd(), '.env') });

const email = process.env.DEV_USER_EMAIL?.trim().toLowerCase();
const password = process.env.DEV_USER_PASSWORD;
const orgName = process.env.DEV_ORG_NAME?.trim() || 'FMOS Dev Organization';
const asSuperUser = process.env.DEV_SUPER_USER !== 'false';

if (!email || !password) {
  console.error('Set DEV_USER_EMAIL and DEV_USER_PASSWORD environment variables.');
  process.exit(1);
}

function slugify(base: string): string {
  return (
    base
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 80) || 'org'
  );
}

async function uniqueSlug(prisma: PrismaClient, base: string): Promise<string> {
  let slug = slugify(base);
  let suffix = 0;
  while (await prisma.organization.findUnique({ where: { slug } })) {
    suffix += 1;
    slug = `${slugify(base)}-${suffix}`;
  }
  return slug;
}

async function main() {
  const prisma = new PrismaClient();

  const ownerRole = await prisma.role.findFirst({
    where: { name: 'Owner', orgId: null },
  });
  if (!ownerRole) {
    throw new Error('Owner role missing. Run: npm run db:seed');
  }

  const freePlan = await prisma.subscriptionPlan.findUnique({ where: { code: 'free' } });
  if (!freePlan) {
    throw new Error('Free plan missing. Run: npm run db:seed');
  }

  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  const existing = await prisma.user.findFirst({
    where: { email, deletedAt: null },
    include: { memberships: { include: { org: true, role: true } } },
  });

  if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: {
        passwordHash,
        isSuperUser: asSuperUser,
        lockedAt: null,
      },
    });

    console.log('Updated existing user:');
    console.log(`  Email:       ${email}`);
    console.log(`  Super user:  ${asSuperUser}`);
    console.log(`  User ID:     ${existing.id}`);
    if (existing.memberships[0]) {
      console.log(`  Organization: ${existing.memberships[0].org.name} (${existing.memberships[0].role.name})`);
    }
    return;
  }

  const slug = await uniqueSlug(prisma, orgName);
  const now = new Date();
  const periodEnd = new Date(now);
  periodEnd.setDate(periodEnd.getDate() + 30);

  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email,
        passwordHash,
        isSuperUser: asSuperUser,
      },
    });

    const org = await tx.organization.create({
      data: {
        name: orgName,
        slug,
        planTier: 'free',
      },
    });

    await tx.organizationMember.create({
      data: { orgId: org.id, userId: user.id, roleId: ownerRole.id },
    });

    await tx.subscription.create({
      data: {
        orgId: org.id,
        planId: freePlan.id,
        status: 'active',
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
      },
    });

    await tx.auditLedger.create({
      data: {
        orgId: org.id,
        userId: user.id,
        action: 'dev_user.created',
        entity: 'user',
        entityId: user.id,
      },
    });

    return { user, org };
  });

  console.log('Created dev user:');
  console.log(`  Email:        ${email}`);
  console.log(`  Super user:   ${asSuperUser}`);
  console.log(`  Role:         Owner (all 19 permissions + billing)`);
  console.log(`  User ID:      ${result.user.id}`);
  console.log(`  Organization: ${result.org.name} (${result.org.slug})`);
  console.log('\nSign in at http://localhost:5173/login');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await new PrismaClient().$disconnect();
  });
