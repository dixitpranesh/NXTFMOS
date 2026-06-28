import { EventEmitter } from 'node:events';

export interface OptimizationStatusEvent {
  runId: string;
  status: string;
  wastePct?: number | null;
  errorMessage?: string | null;
}

class OptimizationEventBus extends EventEmitter {
  emitStatus(event: OptimizationStatusEvent) {
    this.emit(`run:${event.runId}`, event);
  }

  subscribe(runId: string, listener: (event: OptimizationStatusEvent) => void) {
    const channel = `run:${runId}`;
    this.on(channel, listener);
    return () => this.off(channel, listener);
  }
}

export const optimizationEvents = new OptimizationEventBus();
