import type { PrismaClient } from '@prisma/client';
import type { ApiGdprJob } from '@fmos/shared-types';
import { BusinessRuleError, NotFoundError } from '../../lib/errors.js';
import { StorageService } from '../../lib/storage.service.js';
import { env } from '../../config/env.js';

const EXPORT_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export class GdprService {
  private readonly storage = new StorageService();

  constructor(private readonly prisma: PrismaClient) {}

  async startExport(orgId: string, userId: string) {
    const job = await this.prisma.gdprJob.create({
      data: {
        orgId,
        jobType: 'export',
        status: 'processing',
        requestedBy: userId,
      },
    });

    try {
      const payload = await this.collectOrgData(orgId);
      const fileName = `gdpr-export-${orgId}.json`;
      const storageKey = `${orgId}/gdpr/${job.id}/${fileName}`;
      const content = JSON.stringify(payload, null, 2);
      await this.storage.put(storageKey, content, 'application/json');

      const expiresAt = new Date(Date.now() + EXPORT_TTL_MS);
      const completed = await this.prisma.gdprJob.update({
        where: { id: job.id },
        data: {
          status: 'completed',
          storageKey,
          fileName,
          expiresAt,
          completedAt: new Date(),
        },
      });

      return { job: this.toApi(completed) };
    } catch (error) {
      await this.prisma.gdprJob.update({
        where: { id: job.id },
        data: {
          status: 'failed',
          errorMessage: error instanceof Error ? error.message : 'Export failed',
          completedAt: new Date(),
        },
      });
      throw error;
    }
  }

  async getJob(orgId: string, jobId: string) {
    const job = await this.prisma.gdprJob.findFirst({ where: { id: jobId, orgId } });
    if (!job) {
      throw new NotFoundError('GDPR job not found');
    }
    return { job: this.toApi(job) };
  }

  async getExportFile(orgId: string, jobId: string) {
    const job = await this.prisma.gdprJob.findFirst({
      where: { id: jobId, orgId, jobType: 'export', status: 'completed' },
    });
    if (!job?.storageKey) {
      throw new NotFoundError('Export file not found');
    }
    if (job.expiresAt && job.expiresAt < new Date()) {
      throw new BusinessRuleError('Export file has expired');
    }
    const buffer = await this.storage.get(job.storageKey);
    return { job, buffer, fileName: job.fileName ?? 'export.json' };
  }

  async scheduleErasure(orgId: string, userId: string) {
    const org = await this.prisma.organization.findUnique({ where: { id: orgId } });
    if (!org) {
      throw new NotFoundError('Organization not found');
    }

    const subscription = await this.prisma.subscription.findUnique({ where: { orgId } });
    if (subscription && subscription.status === 'active') {
      throw new BusinessRuleError(
        'Cancel subscription before scheduling organization erasure',
      );
    }

    const job = await this.prisma.gdprJob.create({
      data: {
        orgId,
        jobType: 'erasure',
        status: 'completed',
        requestedBy: userId,
        completedAt: new Date(),
      },
    });

    await this.prisma.organization.update({
      where: { id: orgId },
      data: { deletedAt: new Date() },
    });

    await this.prisma.auditLedger.create({
      data: {
        orgId,
        userId,
        action: 'org.erasure_scheduled',
        entity: 'organization',
        entityId: orgId,
        payload: { graceDays: 30 },
      },
    });

    return { job: this.toApi(job) };
  }

  private async collectOrgData(orgId: string) {
    const [org, members, projects, materials, templates, quotes, apiKeys] = await Promise.all([
      this.prisma.organization.findUnique({ where: { id: orgId } }),
      this.prisma.organizationMember.findMany({
        where: { orgId },
        include: { user: { select: { id: true, email: true } }, role: true },
      }),
      this.prisma.project.findMany({ where: { orgId } }),
      this.prisma.material.findMany({ where: { orgId } }),
      this.prisma.template.findMany({ where: { orgId }, include: { items: true } }),
      this.prisma.quote.findMany({ where: { orgId } }),
      this.prisma.apiKey.findMany({
        where: { orgId },
        select: { id: true, name: true, keyPrefix: true, scopes: true, createdAt: true },
      }),
    ]);

    return {
      exportedAt: new Date().toISOString(),
      organization: org,
      members,
      projects,
      materials,
      templates,
      quotes,
      apiKeys,
    };
  }

  private toApi(job: {
    id: string;
    orgId: string;
    jobType: string;
    status: string;
    fileName: string | null;
    errorMessage: string | null;
    expiresAt: Date | null;
    createdAt: Date;
    completedAt: Date | null;
  }): ApiGdprJob {
    const baseUrl = `http://${env.API_HOST === '0.0.0.0' ? 'localhost' : env.API_HOST}:${env.API_PORT}`;
    return {
      id: job.id,
      orgId: job.orgId,
      jobType: job.jobType as ApiGdprJob['jobType'],
      status: job.status as ApiGdprJob['status'],
      downloadUrl:
        job.jobType === 'export' && job.status === 'completed'
          ? `${baseUrl}/v1/organizations/current/export/${job.id}/download`
          : null,
      expiresAt: job.expiresAt?.toISOString() ?? null,
      errorMessage: job.errorMessage,
      createdAt: job.createdAt.toISOString(),
      completedAt: job.completedAt?.toISOString() ?? null,
    };
  }
}
