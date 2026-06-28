import { EventEmitter } from 'node:events';
import type { ProjectSseEventType } from '@fmos/shared-constants';

export interface ProjectEventPayload {
  projectId: string;
  orgId: string;
  type: ProjectSseEventType;
  data: Record<string, unknown>;
}

class ProjectEventBus extends EventEmitter {
  emitProjectEvent(event: ProjectEventPayload) {
    this.emit(`project:${event.projectId}`, event);
  }

  subscribe(projectId: string, listener: (event: ProjectEventPayload) => void) {
    const channel = `project:${projectId}`;
    this.on(channel, listener);
    return () => this.off(channel, listener);
  }
}

export const projectEvents = new ProjectEventBus();
