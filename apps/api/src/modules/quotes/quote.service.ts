import type { PrismaClient } from '@prisma/client';
import type { FastifyBaseLogger } from 'fastify';
import type { CreateQuoteInput, TransitionQuoteInput } from '@fmos/shared-validation';
import type { QuoteStatus } from '@fmos/shared-constants';
import { PORTAL_TOKEN_TTL_DAYS } from '@fmos/shared-constants';
import { BusinessRuleError, NotFoundError } from '../../lib/errors.js';
import { generateSecureToken, hashToken } from '../../lib/crypto.js';
import { env } from '../../config/env.js';
import { AuditRepository } from '../identity/identity.repository.js';
import { emitQuoteStatusChanged } from '../integrations/integration-events.js';
import { MemberRepository } from '../tenancy/tenancy.repository.js';
import { ProjectRepository } from '../projects/project.repository.js';
import { BomService } from '../bom/bom.service.js';
import { RuleEngineService } from '../panels/panel.service.js';
import { QuoteRepository } from './quote.repository.js';
import { SnapshotService } from './snapshot.service.js';
import {
  assertTransitionAllowed,
  shouldLockProject,
  type QuoteActorRole,
} from './quote.state-machine.js';

export class QuoteService {
  private readonly quotes: QuoteRepository;
  private readonly projects: ProjectRepository;
  private readonly members: MemberRepository;
  private readonly audit: AuditRepository;
  private readonly bom: BomService;
  private readonly ruleEngine: RuleEngineService;
  private readonly snapshots: SnapshotService;

  constructor(
    private readonly prisma: PrismaClient,
    private readonly logger?: FastifyBaseLogger,
  ) {
    this.quotes = new QuoteRepository(prisma);
    this.projects = new ProjectRepository(prisma);
    this.members = new MemberRepository(prisma);
    this.audit = new AuditRepository(prisma);
    this.bom = new BomService(prisma);
    this.ruleEngine = new RuleEngineService(prisma);
    this.snapshots = new SnapshotService(prisma);
  }

  async getActiveQuote(orgId: string, projectId: string) {
    const quote = await this.quotes.findActiveByProject(orgId, projectId);
    if (!quote) {
      return { quote: null };
    }
    return { quote: this.quotes.toApi(quote) };
  }

  async createFromProject(orgId: string, userId: string, projectId: string, input: CreateQuoteInput) {
    const project = await this.projects.findById(orgId, projectId);
    if (!project) {
      throw new NotFoundError('Project not found');
    }
    if (project.editLocked) {
      throw new BusinessRuleError('Project is locked — cannot create quote');
    }

    const validation = await this.ruleEngine.validateProject(orgId, projectId);
    if (!validation.passed) {
      throw new BusinessRuleError('Project validation must pass before quote generation');
    }

    const existing = await this.quotes.findActiveByProject(orgId, projectId);
    if (existing) {
      if (existing.status === 'draft') {
        await this.prisma.quote.delete({ where: { id: existing.id } });
      } else {
        throw new BusinessRuleError('An active quote already exists for this project');
      }
    }

    const bom = await this.bom.generate(orgId, projectId);
    const quote = await this.quotes.createWithLineItems({
      orgId,
      projectId,
      taxableValue: bom.taxableValue,
      cgst: bom.cgst,
      sgst: bom.sgst,
      lineItems: bom.lineItems.map((item) => ({
        itemType: item.itemType,
        referenceId: item.referenceId,
        description: item.description,
        quantity: item.quantity,
        baseRate: item.baseRate,
        marginMultiplier: item.marginMultiplier,
        lineCost: item.lineCost,
      })),
    });

    await this.quotes.addRevision({
      orgId,
      quoteId: quote.id,
      actorId: userId,
      actorType: 'user',
      action: 'quote.created',
      fromStatus: null,
      toStatus: 'draft',
    });

    await this.quotes.syncProjectQuoteState(orgId, projectId, 'draft', false);

    if (input.clientEmail) {
      await this.createPortalLink(orgId, userId, quote.id, { clientEmail: input.clientEmail });
    }

    await this.audit.log({
      orgId,
      userId,
      action: 'quote.created',
      entity: 'quote',
      entityId: quote.id,
      payload: { projectId },
    });

    return { quote: this.quotes.toApi(quote) };
  }

  async transition(
    orgId: string,
    userId: string,
    quoteId: string,
    input: TransitionQuoteInput,
    idempotencyKey?: string,
    actorRoleOverride?: QuoteActorRole,
  ) {
    if (idempotencyKey) {
      const cached = await this.quotes.findIdempotency(quoteId, idempotencyKey);
      if (cached) {
        return cached.responseJson as unknown as { quote: ReturnType<QuoteRepository['toApi']> };
      }
    }

    const quote = await this.quotes.findById(orgId, quoteId);
    if (!quote) {
      throw new NotFoundError('Quote not found');
    }

    const current = quote.status as QuoteStatus;
    const target = input.targetStatus;

    const membership = await this.members.findMembership(orgId, userId);
    const actorRole = actorRoleOverride ?? (membership?.role.name as QuoteActorRole) ?? 'Viewer';

    assertTransitionAllowed(current, target, actorRole);

    if (target === 'approved') {
      await this.snapshots.capture(orgId, quote.projectId, quoteId);
    }

    const updated = await this.quotes.updateStatus(orgId, quoteId, target);
    const lock = shouldLockProject(target);
    await this.quotes.syncProjectQuoteState(orgId, quote.projectId, target, lock);

    await this.quotes.addRevision({
      orgId,
      quoteId,
      actorId: userId,
      actorType: actorRoleOverride === 'client' ? 'client' : 'user',
      action: 'quote.transition',
      fromStatus: current,
      toStatus: target,
      comment: input.comment,
    });

    await this.audit.log({
      orgId,
      userId,
      action: 'quote.transition',
      entity: 'quote',
      entityId: quoteId,
      payload: { from: current, to: target },
    });

    const response = { quote: this.quotes.toApi(updated) };

    if (idempotencyKey) {
      await this.quotes.saveIdempotency(orgId, quoteId, idempotencyKey, response);
    }

    void emitQuoteStatusChanged(this.prisma, orgId, quote.projectId, quoteId, target);

    return response;
  }

  async getHistory(orgId: string, quoteId: string) {
    const quote = await this.quotes.findById(orgId, quoteId);
    if (!quote) {
      throw new NotFoundError('Quote not found');
    }
    const revisions = await this.quotes.listRevisions(orgId, quoteId);
    return { revisions: revisions.map((r) => this.quotes.toRevisionApi(r)) };
  }

  async createPortalLink(
    orgId: string,
    userId: string,
    quoteId: string,
    input: { clientEmail: string },
  ) {
    const quote = await this.quotes.findById(orgId, quoteId);
    if (!quote) {
      throw new NotFoundError('Quote not found');
    }

    const rawToken = generateSecureToken(32);
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + PORTAL_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

    await this.prisma.portalToken.create({
      data: {
        orgId,
        quoteId,
        tokenHash,
        clientEmail: input.clientEmail,
        expiresAt,
      },
    });

    const portalUrl = `${env.WEB_URL}/portal/${rawToken}`;
    this.logger?.info({ portalUrl, clientEmail: input.clientEmail }, 'Portal link created (dev)');

    await this.audit.log({
      orgId,
      userId,
      action: 'portal.link_created',
      entity: 'quote',
      entityId: quoteId,
    });

    return {
      portalUrl,
      expiresAt: expiresAt.toISOString(),
      token: rawToken,
    };
  }
}
