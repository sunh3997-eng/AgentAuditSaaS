export type EventType = 'tool_call' | 'decision' | 'output' | 'input' | 'error';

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

export interface AuditClientConfig {
  serverUrl: string;
  agentId: string;
  sessionId?: string;
  debug?: boolean;
}

export interface CaptureOptions {
  parentEventId?: string;
  metadata?: Record<string, unknown>;
}
