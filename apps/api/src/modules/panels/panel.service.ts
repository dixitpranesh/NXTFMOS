import type { PrismaClient } from '@prisma/client';
import type { RuleEvaluationResult, RuleWarning } from '@fmos/shared-types';
import { moduleGeometrySchema } from '@fmos/shared-validation';
import { NotFoundError, BusinessRuleError } from '../../lib/errors.js';
import { SpatialRepository } from '../spatial/spatial.repository.js';
import { PanelRepository } from './panel.repository.js';
import { generatePanelsForModule, splitPanelsBySection } from './layout-engine.service.js';
import { MaterialResolverService, RuleLoaderService } from './material-resolver.service.js';

export class PanelService {
  private readonly spatial: SpatialRepository;
  private readonly panels: PanelRepository;
  private readonly rules: RuleLoaderService;
  private readonly materials: MaterialResolverService;

  constructor(prisma: PrismaClient) {
    this.spatial = new SpatialRepository(prisma);
    this.panels = new PanelRepository(prisma);
    this.rules = new RuleLoaderService(prisma);
    this.materials = new MaterialResolverService(prisma);
  }

  async generateForModule(orgId: string, moduleId: string) {
    const module = await this.spatial.findById(orgId, moduleId);
    if (!module || module.nodeType !== 'module') {
      throw new NotFoundError('Module not found');
    }

    const geometry = moduleGeometrySchema.parse(module.geometry);
    const metadata = (module.metadata as Record<string, unknown>) ?? {};
    const furnitureType = this.rules.getFurnitureType(metadata);
    const ruleJson = await this.rules.loadRule(orgId, furnitureType);

    if (!ruleJson) {
      throw new BusinessRuleError(`No manufacturing rule for furniture type: ${furnitureType}`);
    }

    await this.materials.ensureOrgMaterials(orgId);
    const resolved = await this.materials.resolveForModule(orgId, metadata, ruleJson);

    let drafts = generatePanelsForModule(
      {
        widthMm: geometry.widthMm,
        heightMm: geometry.heightMm,
        depthMm: geometry.depthMm,
      },
      ruleJson,
    );

    drafts = splitPanelsBySection(drafts, geometry.widthMm, ruleJson.maxSectionWidthMm);

    const withMaterial = drafts.map((d) => ({
      ...d,
      materialId: resolved?.materialId ?? null,
    }));

    const saved = await this.panels.replaceForModule(orgId, moduleId, withMaterial);
    return { panels: saved.map((p) => this.panels.toApi(p)) };
  }

  async getModulePanels(orgId: string, moduleId: string) {
    const module = await this.spatial.findById(orgId, moduleId);
    if (!module || module.nodeType !== 'module') {
      throw new NotFoundError('Module not found');
    }
    const panels = await this.panels.findByModule(orgId, moduleId);
    return { panels: panels.map((p) => this.panels.toApi(p)) };
  }
}

export class RuleEngineService {
  private readonly spatial: SpatialRepository;
  private readonly panels: PanelRepository;
  private readonly panelService: PanelService;
  private readonly rules: RuleLoaderService;

  constructor(prisma: PrismaClient) {
    this.spatial = new SpatialRepository(prisma);
    this.panels = new PanelRepository(prisma);
    this.panelService = new PanelService(prisma);
    this.rules = new RuleLoaderService(prisma);
  }

  async validateProject(orgId: string, projectId: string): Promise<RuleEvaluationResult> {
    const nodes = await this.spatial.findByProject(orgId, projectId);
    const modules = nodes.filter((n) => n.nodeType === 'module');
    const warnings: RuleWarning[] = [];
    const errors: RuleWarning[] = [];
    let panelCount = 0;

    for (const mod of modules) {
      const metadata = (mod.metadata as Record<string, unknown>) ?? {};
      const furnitureType = this.rules.getFurnitureType(metadata);
      const rule = await this.rules.loadRule(orgId, furnitureType);

      if (!rule) {
        errors.push({
          ruleId: 'Q-028',
          moduleId: mod.id,
          severity: 'error',
          message: `Missing rule registry for furniture type "${furnitureType}"`,
        });
        continue;
      }

      if (rule.topLaminateThicknessMm !== rule.bottomLaminateThicknessMm) {
        errors.push({
          ruleId: 'REQ-PAN-003',
          moduleId: mod.id,
          severity: 'error',
          message: 'Lamination balance violation: top/bottom thickness mismatch',
        });
      }

      await this.panelService.generateForModule(orgId, mod.id);
      const panels = await this.panels.findByModule(orgId, mod.id);
      panelCount += panels.length;

      for (const panel of panels) {
        if (!panel.materialId) {
          errors.push({
            ruleId: 'REQ-PAN-007',
            moduleId: mod.id,
            severity: 'error',
            message: `Panel ${panel.panelRole} has no material assignment`,
          });
        }
      }

      if (!mod.attachmentRefV3) {
        errors.push({
          ruleId: 'REQ-CAD-002',
          moduleId: mod.id,
          severity: 'error',
          message: 'Module missing attachment_ref_v3',
        });
      }
    }

    return {
      passed: errors.length === 0,
      warnings,
      errors,
      panelCount,
    };
  }
}
