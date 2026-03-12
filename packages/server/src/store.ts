import { AgentEvent, ViolationAlert } from './types';

export class EventStore {
  private events: AgentEvent[] = [];
  private violations: ViolationAlert[] = [];

  addEvent(event: AgentEvent): void {
    this.events.push(event);
  }

  addViolation(violation: ViolationAlert): void {
    this.violations.push(violation);
  }

  getEvents(filters?: {
    agentId?: string;
    sessionId?: string;
    type?: string;
    since?: number;
    limit?: number;
  }): AgentEvent[] {
    let result = [...this.events];
    if (filters?.agentId) result = result.filter(e => e.agentId === filters.agentId);
    if (filters?.sessionId) result = result.filter(e => e.sessionId === filters.sessionId);
    if (filters?.type) result = result.filter(e => e.type === filters.type);
    if (filters?.since) result = result.filter(e => e.timestamp >= filters.since!);
    result.sort((a, b) => a.timestamp - b.timestamp);
    if (filters?.limit) result = result.slice(-filters.limit);
    return result;
  }

  getEventById(id: string): AgentEvent | undefined {
    return this.events.find(e => e.id === id);
  }

  getViolations(filters?: {
    agentId?: string;
    sessionId?: string;
    severity?: string;
    since?: number;
    limit?: number;
  }): ViolationAlert[] {
    let result = [...this.violations];
    if (filters?.agentId) result = result.filter(v => v.agentId === filters.agentId);
    if (filters?.sessionId) result = result.filter(v => v.sessionId === filters.sessionId);
    if (filters?.severity) result = result.filter(v => v.severity === filters.severity);
    if (filters?.since) result = result.filter(v => v.timestamp >= filters.since!);
    result.sort((a, b) => b.timestamp - a.timestamp);
    if (filters?.limit) result = result.slice(0, filters.limit);
    return result;
  }

  getSessionEvents(sessionId: string): AgentEvent[] {
    return this.events.filter(e => e.sessionId === sessionId);
  }

  getRecentEvents(windowMs = 60_000): AgentEvent[] {
    const since = Date.now() - windowMs;
    return this.events.filter(e => e.timestamp >= since);
  }

  getSessionIds(): string[] {
    return [...new Set(this.events.map(e => e.sessionId))];
  }

  getAgentIds(): string[] {
    return [...new Set(this.events.map(e => e.agentId))];
  }

  getStats() {
    const now = Date.now();
    const last24h = now - 24 * 60 * 60 * 1000;
    return {
      totalEvents: this.events.length,
      totalViolations: this.violations.length,
      eventsLast24h: this.events.filter(e => e.timestamp >= last24h).length,
      violationsLast24h: this.violations.filter(v => v.timestamp >= last24h).length,
      agentCount: this.getAgentIds().length,
      sessionCount: this.getSessionIds().length,
      criticalViolations: this.violations.filter(v => v.severity === 'critical').length,
    };
  }
}
