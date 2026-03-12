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

export interface RuleContext {
  recentEvents: AgentEvent[];
  sessionEvents: AgentEvent[];
}

export interface Rule {
  id: string;
  name: string;
  description: string;
  severity: Severity;
  check: (event: AgentEvent, context: RuleContext) => { violated: boolean; message?: string };
}
