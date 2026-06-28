import { PrismaClient } from '@prisma/client';
import {
  DEFAULT_PLAN_LIMITS,
  PERMISSION_CODES,
  ROLE_PERMISSIONS,
  SUBSCRIPTION_PLAN_CODES,
  SYSTEM_ROLE_NAMES,
} from '@fmos/shared-constants';
import { seedEngineering } from './engineering.js';

const prisma = new PrismaClient();

async function seedRoles() {
  for (const roleName of SYSTEM_ROLE_NAMES) {
    let role = await prisma.role.findFirst({
      where: { name: roleName, orgId: null },
    });

    if (!role) {
      role = await prisma.role.create({
        data: { name: roleName, orgId: null },
      });
    }

    const permissions = ROLE_PERMISSIONS[roleName];
    for (const permissionCode of permissions) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionCode: { roleId: role.id, permissionCode },
        },
        update: {},
        create: { roleId: role.id, permissionCode },
      });
    }
  }

  console.log(`Seeded ${SYSTEM_ROLE_NAMES.length} roles with permissions`);
}

async function seedSubscriptionPlans() {
  const planLabels: Record<(typeof SUBSCRIPTION_PLAN_CODES)[number], string> = {
    free: 'Free',
    starter: 'Starter',
    professional: 'Professional',
    enterprise: 'Enterprise',
  };

  const planPrices: Record<(typeof SUBSCRIPTION_PLAN_CODES)[number], number> = {
    free: 0,
    starter: 99900,
    professional: 499900,
    enterprise: 0,
  };

  for (const code of SUBSCRIPTION_PLAN_CODES) {
    await prisma.subscriptionPlan.upsert({
      where: { code },
      update: {
        limits: DEFAULT_PLAN_LIMITS[code],
      },
      create: {
        code,
        name: planLabels[code],
        limits: DEFAULT_PLAN_LIMITS[code],
        priceCents: planPrices[code],
      },
    });
  }

  console.log(`Seeded ${SUBSCRIPTION_PLAN_CODES.length} subscription plans`);
}

async function main() {
  console.log('Starting FMOS database seed...');
  await seedRoles();
  await seedSubscriptionPlans();
  await seedEngineering(prisma);
  console.log(`Verified ${PERMISSION_CODES.length} permission codes defined`);
  console.log('Seed completed successfully');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
