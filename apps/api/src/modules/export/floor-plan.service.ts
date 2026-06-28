import type { PrismaClient } from '@prisma/client';
import type { FloorPlanFormat } from '@fmos/shared-constants';
import { NotFoundError, BusinessRuleError } from '../../lib/errors.js';
import {
  buildFloorPlanInput,
  generateFloorPlanDxf,
  generateFloorPlanPngBuffer,
  generateFloorPlanSvg,
} from './floor-plan.generator.js';

function safeFileName(projectName: string, format: FloorPlanFormat): string {
  const slug = projectName.replace(/\s+/g, '-').toLowerCase().replace(/[^a-z0-9-]/g, '');
  return `${slug || 'project'}-floor-plan.${format}`;
}

export class FloorPlanExportService {
  constructor(private readonly prisma: PrismaClient) {}

  async export(orgId: string, projectId: string, format: FloorPlanFormat) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, orgId, deletedAt: null },
    });
    if (!project) {
      throw new NotFoundError('Project not found');
    }

    const nodes = await this.prisma.spatialNode.findMany({
      where: { orgId, projectId },
    });

    if (nodes.length === 0) {
      throw new BusinessRuleError('Project has no spatial data to export');
    }

    const input = buildFloorPlanInput(project.name, nodes);
    const fileName = safeFileName(project.name, format);

    if (format === 'svg') {
      const content = generateFloorPlanSvg(input);
      return {
        format,
        fileName,
        mimeType: 'image/svg+xml',
        content,
      };
    }

    if (format === 'dxf') {
      const content = generateFloorPlanDxf(input);
      return {
        format,
        fileName,
        mimeType: 'application/dxf',
        content,
      };
    }

    const svg = generateFloorPlanSvg(input);
    return {
      format,
      fileName,
      mimeType: 'image/png',
      content: generateFloorPlanPngBuffer(svg),
      isBinary: true as const,
    };
  }
}
