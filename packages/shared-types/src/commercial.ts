import type { QuoteStatus } from '@fmos/shared-constants';

export interface ApiQuoteLineItem {
  id: string;
  itemType: 'panel' | 'edge_band' | 'hardware' | 'labor';
  referenceId: string;
  description: string;
  quantity: number;
  baseRate: number;
  marginMultiplier: number;
  lineCost: number;
}

export interface ApiQuote {
  id: string;
  orgId: string;
  projectId: string;
  status: QuoteStatus;
  version: number;
  taxableValue: number | null;
  cgst: number | null;
  sgst: number | null;
  createdAt: string;
  updatedAt: string;
  lineItems?: ApiQuoteLineItem[];
}

export interface ApiQuoteRevision {
  id: string;
  quoteId: string;
  actorId: string | null;
  actorType: string;
  action: string;
  fromStatus: QuoteStatus | null;
  toStatus: QuoteStatus | null;
  comment: string | null;
  createdAt: string;
}

export interface ApiPortalSummary {
  projectName: string;
  quoteStatus: QuoteStatus;
  taxableValue: number | null;
  cgst: number | null;
  sgst: number | null;
  lineItemCount: number;
  expiresAt: string;
  clientEmail: string;
}

export interface ApiSubscriptionUsage {
  projects: number;
  members: number;
  modules: number;
  optimizationsThisMonth: number;
}

export interface ApiBillingSubscription {
  planCode: string;
  planName: string;
  status: string;
  limits: Record<string, number>;
  usage: ApiSubscriptionUsage;
  currentPeriodEnd: string;
}

export interface ApiPortalLink {
  portalUrl: string;
  expiresAt: string;
  token: string;
}
