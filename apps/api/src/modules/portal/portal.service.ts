import type { PrismaClient } from '@prisma/client';
import type { ApiPortalSummary } from '@fmos/shared-types';
import type { PortalActionInput } from '@fmos/shared-validation';
import {
  PORTAL_OTP_SEND_LIMIT_PER_HOUR,
  PORTAL_OTP_TTL_MINUTES,
  PORTAL_OTP_VERIFY_LIMIT,
} from '@fmos/shared-constants';
import { BusinessRuleError, NotFoundError } from '../../lib/errors.js';
import { hashToken } from '../../lib/crypto.js';
import { QuoteService } from '../quotes/quote.service.js';
import { NotificationService } from './notification.service.js';

function generateOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export class PortalRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findByTokenHash(tokenHash: string) {
    return this.prisma.portalToken.findFirst({
      where: { tokenHash, revokedAt: null },
      include: {
        quote: { include: { lineItems: true, project: true } },
      },
    });
  }

  countRecentOtpSends(portalTokenId: string, since: Date) {
    return this.prisma.portalOtpAttempt.count({
      where: { portalTokenId, createdAt: { gte: since } },
    });
  }

  createOtpAttempt(portalTokenId: string, otpHash: string, expiresAt: Date) {
    return this.prisma.portalOtpAttempt.create({
      data: { portalTokenId, otpHash, expiresAt },
    });
  }

  findLatestOtp(portalTokenId: string) {
    return this.prisma.portalOtpAttempt.findFirst({
      where: { portalTokenId, verifiedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  markOtpVerified(id: string) {
    return this.prisma.portalOtpAttempt.update({
      where: { id },
      data: { verifiedAt: new Date() },
    });
  }

  incrementOtpAttempts(id: string) {
    return this.prisma.portalOtpAttempt.update({
      where: { id },
      data: { verifyAttempts: { increment: 1 } },
    });
  }
}

export class PortalService {
  private readonly portal: PortalRepository;
  private readonly quoteService: QuoteService;
  private readonly notifications: NotificationService;

  constructor(
    prisma: PrismaClient,
    logger?: import('fastify').FastifyBaseLogger,
  ) {
    this.portal = new PortalRepository(prisma);
    this.quoteService = new QuoteService(prisma, logger);
    this.notifications = new NotificationService(logger);
  }

  private resolveToken(rawToken: string) {
    const tokenHash = hashToken(rawToken);
    return this.portal.findByTokenHash(tokenHash);
  }

  async getSummary(rawToken: string): Promise<ApiPortalSummary> {
    const portal = await this.resolveToken(rawToken);
    if (!portal) {
      throw new NotFoundError('Invalid portal token');
    }
    if (portal.expiresAt < new Date()) {
      throw new BusinessRuleError('Portal token expired', 'portal_expired');
    }

    const quote = portal.quote;
    return {
      projectName: quote.project.name,
      quoteStatus: quote.status as ApiPortalSummary['quoteStatus'],
      taxableValue: quote.taxableValue?.toNumber() ?? null,
      cgst: quote.cgst?.toNumber() ?? null,
      sgst: quote.sgst?.toNumber() ?? null,
      lineItemCount: quote.lineItems.length,
      expiresAt: portal.expiresAt.toISOString(),
      clientEmail: portal.clientEmail,
    };
  }

  async sendOtp(rawToken: string) {
    const portal = await this.resolveToken(rawToken);
    if (!portal) {
      throw new NotFoundError('Invalid portal token');
    }
    if (portal.expiresAt < new Date()) {
      throw new BusinessRuleError('Portal token expired', 'portal_expired');
    }

    const since = new Date(Date.now() - 60 * 60 * 1000);
    const sendCount = await this.portal.countRecentOtpSends(portal.id, since);
    if (sendCount >= PORTAL_OTP_SEND_LIMIT_PER_HOUR) {
      throw new BusinessRuleError('OTP send limit exceeded (3/hour)');
    }

    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + PORTAL_OTP_TTL_MINUTES * 60 * 1000);
    await this.portal.createOtpAttempt(portal.id, hashToken(otp), expiresAt);
    await this.notifications.sendPortalOtp(portal.clientEmail, otp);

    return { sent: true, expiresAt: expiresAt.toISOString() };
  }

  private async verifyOtp(portalTokenId: string, otp: string) {
    const attempt = await this.portal.findLatestOtp(portalTokenId);
    if (!attempt) {
      throw new BusinessRuleError('No OTP requested — request one first');
    }
    if (attempt.expiresAt < new Date()) {
      throw new BusinessRuleError('OTP expired');
    }
    if (attempt.verifyAttempts >= PORTAL_OTP_VERIFY_LIMIT) {
      throw new BusinessRuleError('Too many OTP attempts');
    }
    if (attempt.otpHash !== hashToken(otp)) {
      await this.portal.incrementOtpAttempts(attempt.id);
      throw new BusinessRuleError('Invalid OTP');
    }
    await this.portal.markOtpVerified(attempt.id);
  }

  async approve(rawToken: string, input: PortalActionInput) {
    const portal = await this.resolveToken(rawToken);
    if (!portal) {
      throw new NotFoundError('Invalid portal token');
    }
    if (portal.quote.status !== 'pending_review') {
      throw new BusinessRuleError('Quote is not awaiting client approval');
    }

    await this.verifyOtp(portal.id, input.otp);

    const result = await this.quoteService.transition(
      portal.orgId,
      portal.clientEmail,
      portal.quoteId,
      { targetStatus: 'approved', comment: 'Approved via client portal' },
      undefined,
      'client',
    );

    return result;
  }

  async reject(rawToken: string, input: PortalActionInput) {
    const portal = await this.resolveToken(rawToken);
    if (!portal) {
      throw new NotFoundError('Invalid portal token');
    }
    if (portal.quote.status !== 'pending_review') {
      throw new BusinessRuleError('Quote is not awaiting client review');
    }

    await this.verifyOtp(portal.id, input.otp);

    const result = await this.quoteService.transition(
      portal.orgId,
      portal.clientEmail,
      portal.quoteId,
      {
        targetStatus: 'draft',
        comment: input.reason ?? 'Rejected by client via portal',
      },
      undefined,
      'client',
    );

    return result;
  }
}
