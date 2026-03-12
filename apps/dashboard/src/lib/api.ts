export type EventType = 'tool_call' | 'decision' | 'output' | 'input' | 'error';
export type Severity = 'low' | 'medium' | 'high' | 'critical';

export interface AgentEvent {
  id: string;
  agentId: string;
  sessionId: string;
  timestamp: number;
  type: EventType;
  action: string;
  payload: Record<string, unknown>;
  parentEventId?: string;
  metadata?: Record<string, unknown>;
}

export interface ViolationAlert {
  id: string;
  eventId: string;
  agentId: string;
  sessionId: string;
  ruleId: string;
  ruleName: string;
  severity: Severity;
  message: string;
  timestamp: number;
  webhookSent: boolean;
}

export interface Stats {
  totalEvents: number;
  totalViolations: number;
  eventsLast24h: number;
  violationsLast24h: number;
  agentCount: number;
  sessionCount: number;
  criticalViolations: number;
}

export interface SessionInfo {
  sessionId: string;
  agentId: string;
  eventCount: number;
  startTime: number;
  endTime: number;
}

const BASE = '/api/audit';

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}

export const api = {
  getStats: () => get<Stats>('/stats'),
  getEvents: (params?: { sessionId?: string; agentId?: string; limit?: number }) => {
    const q = new URLSearchParams();
    if (params?.sessionId) q.set('sessionId', params.sessionId);
    if (params?.agentId) q.set('agentId', params.agentId);
    if (params?.limit) q.set('limit', String(params.limit));
    return get<{ events: AgentEvent[]; count: number }>(`/events?${q}`);
  },
  getViolations: (params?: { limit?: number }) => {
    const q = new URLSearchParams();
    if (params?.limit) q.set('limit', String(params.limit));
    return get<{ violations: ViolationAlert[]; count: number }>(`/violations?${q}`);
  },
  getSessions: () => get<{ sessions: SessionInfo[]; count: number }>('/sessions'),
};
