import type { FastifyReply, FastifyRequest } from 'fastify';
import { EditLockedError, NotFoundError } from '../lib/errors.js';

export async function loadProjectForEditGuard(
  request: FastifyRequest,
  projectId: string,
) {
  const orgId = request.authUser!.orgId;
  const project = await request.server.prisma.project.findFirst({
    where: { id: projectId, orgId, deletedAt: null },
  });

  if (!project) {
    throw new NotFoundError('Project not found');
  }

  if (project.editLocked) {
    throw new EditLockedError();
  }

  return project;
}

export function editLockGuardForProject(projectIdParam = 'id') {
  return async (request: FastifyRequest, _reply: FastifyReply) => {
    const params = request.params as Record<string, string>;
    await loadProjectForEditGuard(request, params[projectIdParam]);
  };
}

export async function editLockGuardForNode(request: FastifyRequest, _reply: FastifyReply) {
  const { id } = request.params as { id: string };
  const orgId = request.authUser!.orgId;

  const node = await request.server.prisma.spatialNode.findFirst({
    where: { id, orgId },
    select: { projectId: true },
  });

  if (!node) {
    throw new NotFoundError('Spatial node not found');
  }

  await loadProjectForEditGuard(request, node.projectId);
}
