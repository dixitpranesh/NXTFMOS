import type { PrismaClient } from '@prisma/client';
import type { ApiQuote, ApiQuoteLineItem, ApiQuoteRevision } from '@fmos/shared-types';
import type { QuoteStatus } from '@fmos/shared-constants';

export class QuoteRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findById(orgId: string, id: string) {
    return this.prisma.quote.findFirst({
      where: { id, orgId },
      include: { lineItems: true, project: true },
    });
  }

  findActiveByProject(orgId: string, projectId: string) {
    return this.prisma.quote.findFirst({
      where: {
        orgId,
        projectId,
        status: { not: 'sent_to_factory' },
      },
      orderBy: { createdAt: 'desc' },
      include: { lineItems: true },
    });
  }

  createWithLineItems(data: {
    orgId: string;
    projectId: string;
    taxableValue: number;
    cgst: number;
    sgst: number;
    lineItems: Array<{
      itemType: string;
      referenceId: string;
      description: string;
      quantity: number;
      baseRate: number;
      marginMultiplier: number;
      lineCost: number;
    }>;
  }) {
    return this.prisma.quote.create({
      data: {
        orgId: data.orgId,
        projectId: data.projectId,
        status: 'draft',
        taxableValue: data.taxableValue,
        cgst: data.cgst,
        sgst: data.sgst,
        lineItems: {
          create: data.lineItems.map((item) => ({
            orgId: data.orgId,
            ...item,
          })),
        },
      },
      include: { lineItems: true },
    });
  }

  updateStatus(orgId: string, quoteId: string, status: QuoteStatus, versionIncrement = true) {
    return this.prisma.quote.update({
      where: { id: quoteId, orgId },
      data: {
        status,
        ...(versionIncrement ? { version: { increment: 1 } } : {}),
      },
      include: { lineItems: true },
    });
  }

  addRevision(data: {
    orgId: string;
    quoteId: string;
    actorId: string | null;
    actorType: string;
    action: string;
    fromStatus: QuoteStatus | null;
    toStatus: QuoteStatus | null;
    comment?: string;
  }) {
    return this.prisma.quoteRevisionLog.create({ data });
  }

  listRevisions(orgId: string, quoteId: string) {
    return this.prisma.quoteRevisionLog.findMany({
      where: { orgId, quoteId },
      orderBy: { createdAt: 'asc' },
    });
  }

  findIdempotency(quoteId: string, key: string) {
    return this.prisma.quoteTransitionIdempotency.findUnique({
      where: { quoteId_idempotencyKey: { quoteId, idempotencyKey: key } },
    });
  }

  saveIdempotency(orgId: string, quoteId: string, key: string, response: object) {
    return this.prisma.quoteTransitionIdempotency.create({
      data: {
        orgId,
        quoteId,
        idempotencyKey: key,
        responseJson: response as object,
      },
    });
  }

  syncProjectQuoteState(orgId: string, projectId: string, status: QuoteStatus, editLocked: boolean) {
    return this.prisma.project.updateMany({
      where: { id: projectId, orgId },
      data: { quoteStatus: status, editLocked },
    });
  }

  toApi(quote: {
    id: string;
    orgId: string;
    projectId: string;
    status: string;
    version: number;
    taxableValue: { toNumber(): number } | null;
    cgst: { toNumber(): number } | null;
    sgst: { toNumber(): number } | null;
    createdAt: Date;
    updatedAt: Date;
    lineItems?: Array<{
      id: string;
      itemType: string;
      referenceId: string;
      description: string;
      quantity: { toNumber(): number };
      baseRate: { toNumber(): number };
      marginMultiplier: { toNumber(): number };
      lineCost: { toNumber(): number };
    }>;
  }): ApiQuote {
    return {
      id: quote.id,
      orgId: quote.orgId,
      projectId: quote.projectId,
      status: quote.status as QuoteStatus,
      version: quote.version,
      taxableValue: quote.taxableValue?.toNumber() ?? null,
      cgst: quote.cgst?.toNumber() ?? null,
      sgst: quote.sgst?.toNumber() ?? null,
      createdAt: quote.createdAt.toISOString(),
      updatedAt: quote.updatedAt.toISOString(),
      lineItems: quote.lineItems?.map((item) => this.toLineItemApi(item)),
    };
  }

  toLineItemApi(item: {
    id: string;
    itemType: string;
    referenceId: string;
    description: string;
    quantity: { toNumber(): number };
    baseRate: { toNumber(): number };
    marginMultiplier: { toNumber(): number };
    lineCost: { toNumber(): number };
  }): ApiQuoteLineItem {
    return {
      id: item.id,
      itemType: item.itemType as ApiQuoteLineItem['itemType'],
      referenceId: item.referenceId,
      description: item.description,
      quantity: item.quantity.toNumber(),
      baseRate: item.baseRate.toNumber(),
      marginMultiplier: item.marginMultiplier.toNumber(),
      lineCost: item.lineCost.toNumber(),
    };
  }

  toRevisionApi(row: {
    id: string;
    quoteId: string;
    actorId: string | null;
    actorType: string;
    action: string;
    fromStatus: string | null;
    toStatus: string | null;
    comment: string | null;
    createdAt: Date;
  }): ApiQuoteRevision {
    return {
      id: row.id,
      quoteId: row.quoteId,
      actorId: row.actorId,
      actorType: row.actorType,
      action: row.action,
      fromStatus: row.fromStatus as QuoteStatus | null,
      toStatus: row.toStatus as QuoteStatus | null,
      comment: row.comment,
      createdAt: row.createdAt.toISOString(),
    };
  }
}
