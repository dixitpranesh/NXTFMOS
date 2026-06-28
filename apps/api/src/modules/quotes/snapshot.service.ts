import type { PrismaClient } from '@prisma/client';
import { SpatialRepository } from '../spatial/spatial.repository.js';
import { PanelRepository } from '../panels/panel.repository.js';
import { buildSpatialTree } from '../spatial/spatial.tree-builder.js';

export class SnapshotService {
  private readonly spatial: SpatialRepository;
  private readonly panels: PanelRepository;

  constructor(private readonly prisma: PrismaClient) {
    this.spatial = new SpatialRepository(prisma);
    this.panels = new PanelRepository(prisma);
  }

  async capture(orgId: string, projectId: string, quoteId: string) {
    const nodes = await this.spatial.findByProject(orgId, projectId);
    const panelRows = await this.panels.findByProject(orgId, projectId);

    const snapshot = {
      capturedAt: new Date().toISOString(),
      spatialTree: buildSpatialTree(nodes.map((n) => this.spatial.toApi(n))),
      panels: panelRows.map((p) => this.panels.toApi(p)),
    };

    return this.prisma.structuralSnapshot.create({
      data: {
        orgId,
        quoteId,
        snapshotJson: snapshot as object,
      },
    });
  }
}
