export interface AuditEvent {
  id: string;
  agentId: string;
  sessionId: string;
  timestamp: string;
  type: 'tool_call' | 'decision' | 'output' | 'error' | 'permission_check';
  action: string;
  input?: Record<string, unknown>;
  output?: Record<string, unknown>;
  parentEventId?: string;
  metadata?: Record<string, unknown>;
}

export interface AuditSDKConfig {
  endpoint: string;
  agentId: string;
  sessionId?: string;
  onError?: (err: Error) => void;
}

export class AuditSDK {
  private config: AuditSDKConfig;
  private sessionId: string;
  private buffer: AuditEvent[] = [];
  private flushInterval: ReturnType<typeof setInterval> | null = null;

  constructor(config: AuditSDKConfig) {
    this.config = config;
    this.sessionId = config.sessionId || this.generateId();
    this.flushInterval = setInterval(() => this.flush(), 5000);
  }

  capture(type: AuditEvent['type'], action: string, details?: {
    input?: Record<string, unknown>;
    output?: Record<string, unknown>;
    parentEventId?: string;
    metadata?: Record<string, unknown>;
  }): string {
    const id = this.generateId();
    const event: AuditEvent = {
      id,
      agentId: this.config.agentId,
      sessionId: this.sessionId,
      timestamp: new Date().toISOString(),
      type,
      action,
      ...details,
    };
    this.buffer.push(event);
    if (this.buffer.length >= 50) this.flush();
    return id;
  }

  wrapToolCall<T>(toolName: string, fn: () => T | Promise<T>, parentEventId?: string): Promise<T> {
    const eventId = this.capture('tool_call', toolName, {
      input: { toolName },
      parentEventId,
    });
    const start = Date.now();
    return Promise.resolve(fn()).then(
      (result) => {
        this.capture('output', `${toolName}_result`, {
          output: { result: String(result).slice(0, 1000), durationMs: Date.now() - start },
          parentEventId: eventId,
        });
        return result;
      },
      (err) => {
        this.capture('error', `${toolName}_error`, {
          output: { error: String(err), durationMs: Date.now() - start },
          parentEventId: eventId,
        });
        throw err;
      }
    );
  }

  async flush(): Promise<void> {
    if (this.buffer.length === 0) return;
    const events = [...this.buffer];
    this.buffer = [];
    try {
      await fetch(`${this.config.endpoint}/api/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ events }),
      });
    } catch (err) {
      this.config.onError?.(err as Error);
      this.buffer.unshift(...events);
    }
  }

  destroy(): void {
    if (this.flushInterval) clearInterval(this.flushInterval);
    this.flush();
  }

  private generateId(): string {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }
}
