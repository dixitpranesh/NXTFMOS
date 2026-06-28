import type { SpatialNodeType } from '@fmos/shared-constants';
import { SPATIAL_CHILD_RULES, SPATIAL_PARENT_RULES } from '@fmos/shared-constants';
import type { CreateSpatialNodeInput } from '@fmos/shared-validation';
import { validateGeometry } from '@fmos/shared-validation';
import { BusinessRuleError, ValidationError } from '../../lib/errors.js';

const ATTACHMENT_REF_PATTERN = /^wall:([0-9a-f-]{36});offset=(\d+(?:\.\d+)?)$/i;

export function validateHierarchy(
  nodeType: SpatialNodeType,
  parentType: SpatialNodeType | null,
  parentId: string | null,
) {
  const expectedParent = SPATIAL_PARENT_RULES[nodeType];

  if (expectedParent === null) {
    if (parentId !== null) {
      throw new BusinessRuleError(`${nodeType} must be a root node (parentId must be null)`);
    }
    return;
  }

  if (!parentId || !parentType) {
    throw new BusinessRuleError(`${nodeType} requires a parent of type ${expectedParent}`);
  }

  if (parentType !== expectedParent) {
    throw new BusinessRuleError(
      `${nodeType} must be nested under ${expectedParent}, got ${parentType}`,
    );
  }

  if (!SPATIAL_CHILD_RULES[parentType].includes(nodeType)) {
    throw new BusinessRuleError(`Invalid parent-child relationship: ${parentType} → ${nodeType}`);
  }
}

export function parseAndValidateGeometry(nodeType: SpatialNodeType, geometry: unknown) {
  try {
    return validateGeometry(nodeType, geometry);
  } catch (error) {
    throw new ValidationError(
      [{ field: 'geometry', message: `Invalid geometry for node type ${nodeType}` }],
      'Geometry validation failed',
    );
  }
}

export function validateModuleAttachment(
  input: CreateSpatialNodeInput,
  parentWallId: string,
) {
  if (input.nodeType !== 'module') {
    return;
  }

  if (!input.attachmentRefV3) {
    throw new BusinessRuleError('attachment_ref_v3 is required for module nodes (REQ-CAD-002)');
  }

  const match = ATTACHMENT_REF_PATTERN.exec(input.attachmentRefV3);
  if (!match) {
    throw new BusinessRuleError(
      'attachment_ref_v3 must match format wall:{wallId};offset={mm}',
    );
  }

  const [, wallId] = match;
  if (wallId !== parentWallId) {
    throw new BusinessRuleError('attachment_ref_v3 wall ID must match parent wall');
  }
}

export function buildAttachmentRefV3(wallId: string, offsetMm: number) {
  return `wall:${wallId};offset=${offsetMm.toFixed(2)}`;
}

export function wallLengthMm(geometry: { start: { x: number; y: number }; end: { x: number; y: number } }) {
  const dx = geometry.end.x - geometry.start.x;
  const dy = geometry.end.y - geometry.start.y;
  return Math.sqrt(dx * dx + dy * dy);
}
