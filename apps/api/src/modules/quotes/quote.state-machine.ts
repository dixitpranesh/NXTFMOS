import type { QuoteStatus } from '@fmos/shared-constants';
import { QUOTE_TRANSITIONS } from '@fmos/shared-constants';
import { BusinessRuleError, ForbiddenError } from '../../lib/errors.js';

export type QuoteActorRole = 'Owner' | 'Admin' | 'Designer' | 'Viewer' | 'client' | 'system';

const ADMIN_ROLES: QuoteActorRole[] = ['Owner', 'Admin'];

export function assertTransitionAllowed(
  current: QuoteStatus,
  target: QuoteStatus,
  actorRole: QuoteActorRole,
): void {
  const allowed = QUOTE_TRANSITIONS[current];
  if (!allowed.includes(target)) {
    throw new BusinessRuleError(`Invalid quote transition: ${current} → ${target}`);
  }

  if (actorRole === 'client') {
    if (current === 'pending_review' && (target === 'approved' || target === 'draft')) {
      return;
    }
    throw new ForbiddenError('Client portal actions limited to approve or reject');
  }

  if (actorRole === 'Designer') {
    if (current === 'draft' && target === 'pending_review') return;
    throw new ForbiddenError('Designers cannot skip workflow steps (REQ-QTE-002)');
  }

  if (actorRole === 'Viewer') {
    throw new ForbiddenError('Viewers cannot transition quotes');
  }

  if (!ADMIN_ROLES.includes(actorRole)) {
    throw new ForbiddenError('Insufficient role for this quote transition');
  }
}

export function shouldLockProject(target: QuoteStatus): boolean {
  return target === 'approved' || target === 'sent_to_factory';
}
