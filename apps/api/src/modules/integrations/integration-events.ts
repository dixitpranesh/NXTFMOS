import type { PrismaClient } from '@prisma/client';
import type { WebhookEventType } from '@fmos/shared-constants';
import { WebhookService } from './webhook.service.js';
import { projectEvents } from './project-events.bus.js';

export async function emitQuoteStatusChanged(
  prisma: PrismaClient,
  orgId: string,
  projectId: string,
  quoteId: string,
  status: string,
) {
  projectEvents.emitProjectEvent({
    projectId,
    orgId,
    type: 'quote_status_changed',
    data: { quoteId, status },
  });

  if (status === 'approved') {
    await new WebhookService(prisma).dispatch(orgId, 'quote.approved', { quoteId, projectId });
  }
  if (status === 'sent_to_factory') {
    await new WebhookService(prisma).dispatch(orgId, 'quote.sent_to_factory', {
      quoteId,
      projectId,
    });
  }
}

export async function emitOptimizationComplete(
  prisma: PrismaClient,
  orgId: string,
  projectId: string,
  runId: string,
  wastePct: number,
) {
  projectEvents.emitProjectEvent({
    projectId,
    orgId,
    type: 'optimization_complete',
    data: { runId, wastePct },
  });

  await new WebhookService(prisma).dispatch(orgId, 'optimization.complete', {
    projectId,
    runId,
    wastePct,
  });
}

export async function emitMemberInvited(
  prisma: PrismaClient,
  orgId: string,
  inviteId: string,
  email: string,
) {
  await new WebhookService(prisma).dispatch(orgId, 'member.invited' as WebhookEventType, {
    inviteId,
    email,
  });
}

export async function emitValidationComplete(
  orgId: string,
  projectId: string,
  passed: boolean,
  panelCount: number,
) {
  projectEvents.emitProjectEvent({
    projectId,
    orgId,
    type: 'validation_complete',
    data: { passed, panelCount },
  });
}
