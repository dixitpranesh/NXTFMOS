import type { PrismaClient } from '@prisma/client';
import type { WebhookEventType } from '@fmos/shared-constants';
import type { ApiWebhookConfig, ApiWebhookDelivery } from '@fmos/shared-types';
import { generateSecureToken } from '../../lib/crypto.js';
import { NotFoundError } from '../../lib/errors.js';
import { assertSafeWebhookUrl } from '../../lib/webhook-url.validation.js';
import { signWebhookPayload } from './webhook.signature.js';

export class WebhookService {
  constructor(private readonly prisma: PrismaClient) {}

  async create(
    orgId: string,
    input: { url: string; events: WebhookEventType[]; secret?: string },
  ) {
    assertSafeWebhookUrl(input.url);
    const signingSecret = input.secret ?? generateSecureToken(24);
    const config = await this.prisma.webhookConfig.create({
      data: {
        orgId,
        url: input.url,
        events: input.events as unknown as object,
        secretHash: signingSecret,
      },
    });

    return {
      webhook: this.toApi(config),
      secret: signingSecret,
    };
  }

  async list(orgId: string) {
    const configs = await this.prisma.webhookConfig.findMany({
      where: { orgId },
      orderBy: { createdAt: 'desc' },
    });
    return { items: configs.map((c) => this.toApi(c)) };
  }

  async update(
    orgId: string,
    id: string,
    input: { url?: string; events?: WebhookEventType[]; enabled?: boolean },
  ) {
    const existing = await this.prisma.webhookConfig.findFirst({ where: { id, orgId } });
    if (!existing) {
      throw new NotFoundError('Webhook not found');
    }

    if (input.url) {
      assertSafeWebhookUrl(input.url);
    }

    const updated = await this.prisma.webhookConfig.update({
      where: { id },
      data: {
        url: input.url,
        events: input.events ? (input.events as unknown as object) : undefined,
        enabled: input.enabled,
      },
    });

    return { webhook: this.toApi(updated) };
  }

  async delete(orgId: string, id: string) {
    const result = await this.prisma.webhookConfig.deleteMany({ where: { id, orgId } });
    if (result.count === 0) {
      throw new NotFoundError('Webhook not found');
    }
  }

  async listDeliveries(orgId: string, webhookId: string, limit = 20) {
    const config = await this.prisma.webhookConfig.findFirst({ where: { id: webhookId, orgId } });
    if (!config) {
      throw new NotFoundError('Webhook not found');
    }

    const deliveries = await this.prisma.webhookDelivery.findMany({
      where: { webhookConfigId: webhookId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return { items: deliveries.map((d) => this.toDeliveryApi(d)) };
  }

  async dispatch(orgId: string, eventType: WebhookEventType, payload: Record<string, unknown>) {
    const configs = await this.prisma.webhookConfig.findMany({
      where: { orgId, enabled: true },
    });

    const envelope = {
      event: eventType,
      orgId,
      timestamp: new Date().toISOString(),
      data: payload,
    };
    const body = JSON.stringify(envelope);

    for (const config of configs) {
      const events = config.events as WebhookEventType[];
      if (!events.includes(eventType)) {
        continue;
      }

      const delivery = await this.prisma.webhookDelivery.create({
        data: {
          orgId,
          webhookConfigId: config.id,
          eventType,
          payload: envelope as object,
          status: 'pending',
        },
      });

      await this.deliver(config.url, config.secretHash, body, envelope.event, delivery.id);
    }
  }

  async test(orgId: string, webhookId: string) {
    const config = await this.prisma.webhookConfig.findFirst({ where: { id: webhookId, orgId } });
    if (!config) {
      throw new NotFoundError('Webhook not found');
    }

    const envelope = {
      event: 'test.ping',
      orgId,
      timestamp: new Date().toISOString(),
      data: { message: 'FMOS webhook test' },
    };
    const body = JSON.stringify(envelope);

    const delivery = await this.prisma.webhookDelivery.create({
      data: {
        orgId,
        webhookConfigId: config.id,
        eventType: 'test.ping',
        payload: envelope as object,
        status: 'pending',
      },
    });

    return this.deliver(config.url, config.secretHash, body, envelope.event, delivery.id);
  }

  private async deliver(
    url: string,
    signingSecret: string,
    body: string,
    eventName: string,
    deliveryId: string,
  ) {
    const signature = signWebhookPayload(signingSecret, body);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-FMOS-Signature': signature,
          'X-FMOS-Event': eventName,
        },
        body,
        signal: AbortSignal.timeout(15000),
      });

      await this.prisma.webhookDelivery.update({
        where: { id: deliveryId },
        data: {
          status: response.ok ? 'delivered' : 'failed',
          responseCode: response.status,
          attemptCount: { increment: 1 },
          deliveredAt: response.ok ? new Date() : null,
        },
      });

      return { delivered: response.ok, statusCode: response.status, signature };
    } catch (error) {
      await this.prisma.webhookDelivery.update({
        where: { id: deliveryId },
        data: {
          status: 'failed',
          attemptCount: { increment: 1 },
        },
      });
      return {
        delivered: false,
        error: error instanceof Error ? error.message : 'Delivery failed',
        signature,
      };
    }
  }

  private toApi(config: {
    id: string;
    orgId: string;
    url: string;
    events: unknown;
    enabled: boolean;
    createdAt: Date;
    updatedAt: Date;
  }): ApiWebhookConfig {
    return {
      id: config.id,
      orgId: config.orgId,
      url: config.url,
      events: config.events as WebhookEventType[],
      enabled: config.enabled,
      createdAt: config.createdAt.toISOString(),
      updatedAt: config.updatedAt.toISOString(),
    };
  }

  private toDeliveryApi(d: {
    id: string;
    eventType: string;
    status: string;
    responseCode: number | null;
    attemptCount: number;
    deliveredAt: Date | null;
    createdAt: Date;
  }): ApiWebhookDelivery {
    return {
      id: d.id,
      eventType: d.eventType,
      status: d.status,
      responseCode: d.responseCode,
      attemptCount: d.attemptCount,
      deliveredAt: d.deliveredAt?.toISOString() ?? null,
      createdAt: d.createdAt.toISOString(),
    };
  }
}
