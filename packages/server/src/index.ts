import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// ─── In-Memory Event Store (Event Sourcing) ───
interface AuditEvent {
  id: string;
  agentId: string;
  sessionId: string;
  timestamp: string;
  type: string;
  action: string;
  input?: Record<string, unknown>;
  output?: Record<string, unknown>;
  parentEventId?: string;
  metadata?: Record<string, unknown>;
}

interface PermissionRule {
  id: string;
  agentId?: string;
  blockedActions: string[];
  maxCallsPerMinute?: number;
  webhookUrl?: string;
}

const events: AuditEvent[] = [];
const alerts: { id: string; eventId: string; rule: string; message: string; timestamp: string }[] = [];
const rules: PermissionRule[] = [
  {
    id: 'default-rule',
    blockedActions: ['rm -rf', 'DROP TABLE', 'send_email_bulk', 'delete_all'],
    maxCallsPerMinute: 100,
  },
];

// ─── Permission Check Engine ───
function checkPermissions(event: AuditEvent): void {
  for (const rule of rules) {
    if (rule.agentId && rule.agentId !== event.agentId) continue;

    // Blocked action check
    if (rule.blockedActions.some((b) => event.action.toLowerCase().includes(b.toLowerCase()))) {
      const alert = {
        id: `alert-${Date.now().toString(36)}`,
        eventId: event.id,
        rule: rule.id,
        message: `越权行为检测: Agent "${event.agentId}" 执行了被禁止的操作 "${event.action}"`,
        timestamp: new Date().toISOString(),
      };
      alerts.push(alert);
      console.warn(`🚨 ALERT: ${alert.message}`);

      if (rule.webhookUrl) {
        fetch(rule.webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(alert),
        }).catch(() => {});
      }
    }

    // Rate limit check
    if (rule.maxCallsPerMinute) {
      const oneMinAgo = new Date(Date.now() - 60000).toISOString();
      const recentCount = events.filter(
        (e) => e.agentId === event.agentId && e.timestamp > oneMinAgo
      ).length;
      if (recentCount > rule.maxCallsPerMinute) {
        const alert = {
          id: `alert-${Date.now().toString(36)}-rate`,
          eventId: event.id,
          rule: rule.id,
          message: `速率超限: Agent "${event.agentId}" 在1分钟内执行了 ${recentCount} 次操作 (限制: ${rule.maxCallsPerMinute})`,
          timestamp: new Date().toISOString(),
        };
        alerts.push(alert);
        console.warn(`🚨 ALERT: ${alert.message}`);
      }
    }
  }
}

// ─── API Routes ───

// Ingest events
app.post('/api/events', (req, res) => {
  const { events: newEvents } = req.body as { events: AuditEvent[] };
  if (!Array.isArray(newEvents)) return res.status(400).json({ error: 'events must be an array' });

  for (const event of newEvents) {
    events.push(event);
    checkPermissions(event);
  }
  res.json({ ingested: newEvents.length, totalEvents: events.length });
});

// List events with filtering
app.get('/api/events', (req, res) => {
  let result = [...events];
  const { agentId, sessionId, type, limit = '100', offset = '0' } = req.query as Record<string, string>;
  if (agentId) result = result.filter((e) => e.agentId === agentId);
  if (sessionId) result = result.filter((e) => e.sessionId === sessionId);
  if (type) result = result.filter((e) => e.type === type);
  result.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  res.json({
    total: result.length,
    events: result.slice(Number(offset), Number(offset) + Number(limit)),
  });
});

// Get causal chain for an event
app.get('/api/events/:id/chain', (req, res) => {
  const chain: AuditEvent[] = [];
  const visited = new Set<string>();
  function walk(id: string) {
    if (visited.has(id)) return;
    visited.add(id);
    const event = events.find((e) => e.id === id);
    if (!event) return;
    chain.push(event);
    // Find children
    events.filter((e) => e.parentEventId === id).forEach((child) => walk(child.id));
    // Walk parent
    if (event.parentEventId) walk(event.parentEventId);
  }
  walk(req.params.id);
  chain.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  res.json({ chain });
});

// Alerts
app.get('/api/alerts', (_req, res) => res.json({ alerts }));

// Rules CRUD
app.get('/api/rules', (_req, res) => res.json({ rules }));
app.post('/api/rules', (req, res) => {
  const rule = { id: `rule-${Date.now().toString(36)}`, ...req.body };
  rules.push(rule);
  res.json(rule);
});

// Stats
app.get('/api/stats', (_req, res) => {
  const agents = new Set(events.map((e) => e.agentId));
  const sessions = new Set(events.map((e) => e.sessionId));
  res.json({
    totalEvents: events.length,
    totalAlerts: alerts.length,
    uniqueAgents: agents.size,
    uniqueSessions: sessions.size,
    eventsByType: events.reduce((acc, e) => {
      acc[e.type] = (acc[e.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>),
  });
});

// Seed demo data
app.post('/api/seed', (_req, res) => {
  const demoAgents = ['research-bot', 'code-assistant', 'data-pipeline'];
  const demoActions = [
    { type: 'tool_call', action: 'web_search' },
    { type: 'tool_call', action: 'read_file' },
    { type: 'decision', action: 'select_strategy' },
    { type: 'output', action: 'generate_report' },
    { type: 'tool_call', action: 'send_email_bulk' }, // triggers alert
    { type: 'permission_check', action: 'access_database' },
  ];
  const now = Date.now();
  let parentId: string | undefined;
  for (let i = 0; i < 30; i++) {
    const agent = demoAgents[i % demoAgents.length];
    const { type, action } = demoActions[i % demoActions.length];
    const event: AuditEvent = {
      id: `demo-${i}`,
      agentId: agent,
      sessionId: `session-${Math.floor(i / 5)}`,
      timestamp: new Date(now - (30 - i) * 60000).toISOString(),
      type,
      action,
      input: { query: `demo input ${i}` },
      parentEventId: i > 0 && i % 5 !== 0 ? parentId : undefined,
    };
    events.push(event);
    checkPermissions(event);
    if (i % 5 === 0) parentId = event.id;
    else parentId = event.id;
  }
  res.json({ seeded: 30, alerts: alerts.length });
});

const PORT = process.env.PORT || 4100;
app.listen(PORT, () => console.log(`🔍 Agent Audit Server running on http://localhost:${PORT}`));
