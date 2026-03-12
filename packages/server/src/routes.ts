import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { EventStore } from './store';
import { defaultRules } from './rules';
import { sendWebhook } from './webhook';
import { AgentEvent, ViolationAlert } from './types';

export function createRoutes(store: EventStore, webhookUrl?: string): Router {
  const router = Router();

  // POST /events — ingest a single agent event
  router.post('/events', async (req: Request, res: Response) => {
    const body = req.body as Partial<AgentEvent>;

    if (!body.id || !body.agentId || !body.sessionId || !body.type || !body.action) {
      return res.status(400).json({
        error: 'Missing required fields: id, agentId, sessionId, type, action',
      });
    }

    const event: AgentEvent = {
      id: body.id,
      agentId: body.agentId,
      sessionId: body.sessionId,
      timestamp: body.timestamp ?? Date.now(),
      type: body.type,
      action: body.action,
      payload: body.payload ?? {},
      parentEventId: body.parentEventId,
      metadata: body.metadata,
    };

    store.addEvent(event);

    // Run rule engine
    const sessionEvents = store.getSessionEvents(event.sessionId);
    const recentEvents = store.getRecentEvents(60_000);
    const context = { sessionEvents, recentEvents };
    const violations: ViolationAlert[] = [];

    for (const rule of defaultRules) {
      const result = rule.check(event, context);
      if (result.violated) {
        const alert: ViolationAlert = {
          id: uuidv4(),
          eventId: event.id,
          agentId: event.agentId,
          sessionId: event.sessionId,
          ruleId: rule.id,
          ruleName: rule.name,
          severity: rule.severity,
          message: result.message ?? rule.description,
          timestamp: Date.now(),
          webhookSent: false,
        };

        if (webhookUrl) {
          alert.webhookSent = await sendWebhook(webhookUrl, alert);
        }

        store.addViolation(alert);
        violations.push(alert);

        console.warn(
          `[VIOLATION] ${rule.severity.toUpperCase()} — ${rule.name}: ${alert.message} (agent=${event.agentId})`
        );
      }
    }

    return res.status(201).json({ event, violations });
  });

  // POST /events/batch — ingest multiple events
  router.post('/events/batch', async (req: Request, res: Response) => {
    const events = req.body as AgentEvent[];
    if (!Array.isArray(events)) {
      return res.status(400).json({ error: 'Body must be an array of events' });
    }

    const results = [];
    for (const evt of events) {
      const fakeReq = { body: evt } as Request;
      const collected: unknown[] = [];
      const fakeRes = {
        status: () => ({ json: (d: unknown) => collected.push(d) }),
      } as unknown as Response;
      // Re-use route handler logic inline
      if (!evt.id || !evt.agentId || !evt.sessionId || !evt.type || !evt.action) continue;
      store.addEvent(evt);
      results.push(evt.id);
    }

    return res.status(201).json({ inserted: results.length, ids: results });
  });

  // GET /events — list events with optional filters
  router.get('/events', (req: Request, res: Response) => {
    const { agentId, sessionId, type, since, limit } = req.query;
    const events = store.getEvents({
      agentId: agentId as string,
      sessionId: sessionId as string,
      type: type as string,
      since: since ? Number(since) : undefined,
      limit: limit ? Number(limit) : 200,
    });
    return res.json({ events, count: events.length });
  });

  // GET /events/:id — get a single event
  router.get('/events/:id', (req: Request, res: Response) => {
    const event = store.getEventById(req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found' });
    return res.json(event);
  });

  // GET /violations — list violation alerts
  router.get('/violations', (req: Request, res: Response) => {
    const { agentId, sessionId, severity, since, limit } = req.query;
    const violations = store.getViolations({
      agentId: agentId as string,
      sessionId: sessionId as string,
      severity: severity as string,
      since: since ? Number(since) : undefined,
      limit: limit ? Number(limit) : 100,
    });
    return res.json({ violations, count: violations.length });
  });

  // GET /stats — summary statistics
  router.get('/stats', (_req: Request, res: Response) => {
    return res.json(store.getStats());
  });

  // GET /rules — list active rules
  router.get('/rules', (_req: Request, res: Response) => {
    return res.json(
      defaultRules.map(({ id, name, description, severity }) => ({
        id,
        name,
        description,
        severity,
      }))
    );
  });

  // GET /sessions — list all session IDs with event counts
  router.get('/sessions', (_req: Request, res: Response) => {
    const sessionIds = store.getSessionIds();
    const sessions = sessionIds.map(sessionId => {
      const events = store.getSessionEvents(sessionId);
      const agentId = events[0]?.agentId ?? 'unknown';
      return {
        sessionId,
        agentId,
        eventCount: events.length,
        startTime: Math.min(...events.map(e => e.timestamp)),
        endTime: Math.max(...events.map(e => e.timestamp)),
      };
    });
    sessions.sort((a, b) => b.endTime - a.endTime);
    return res.json({ sessions, count: sessions.length });
  });

  // GET /health
  router.get('/health', (_req, res) => res.json({ status: 'ok', timestamp: Date.now() }));

  return router;
}
