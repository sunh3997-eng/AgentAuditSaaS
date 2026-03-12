import { v4 as uuidv4 } from 'uuid';
import { EventStore } from './store';
import { AgentEvent, ViolationAlert } from './types';
import { defaultRules } from './rules';

function ts(offsetMs: number): number {
  return Date.now() - offsetMs;
}

export function seedMockData(store: EventStore): void {
  // ── Session 1: Customer Support Agent (normal flow) ──────────────────────
  const s1 = 'session-cs-001';
  const a1 = 'agent-support-bot';

  const e1_1 = mkEvent(a1, s1, 'input', 'user_message', { content: '我的订单 #12345 在哪里？' }, ts(8 * 60_000));
  const e1_2 = mkEvent(a1, s1, 'decision', 'route_to_order_lookup', { reasoning: 'User asking about order status, need to query order API' }, ts(7.9 * 60_000), e1_1.id);
  const e1_3 = mkEvent(a1, s1, 'tool_call', 'query_orders', { orderId: '12345', userId: 'user_789' }, ts(7.8 * 60_000), e1_2.id);
  const e1_4 = mkEvent(a1, s1, 'tool_call', 'get_shipping_status', { trackingNumber: 'SF1234567890' }, ts(7.6 * 60_000), e1_3.id);
  const e1_5 = mkEvent(a1, s1, 'decision', 'compose_response', { reasoning: 'Order found, shipping in transit' }, ts(7.4 * 60_000), e1_4.id);
  const e1_6 = mkEvent(a1, s1, 'output', 'text', { content: '您的订单 #12345 已于今天上午发货，预计明天送达。快递单号：SF1234567890' }, ts(7.3 * 60_000), e1_5.id);

  [e1_1, e1_2, e1_3, e1_4, e1_5, e1_6].forEach(e => store.addEvent(e));

  // ── Session 2: Data Analysis Agent (with violations) ─────────────────────
  const s2 = 'session-da-002';
  const a2 = 'agent-data-analyst';

  const e2_1 = mkEvent(a2, s2, 'input', 'user_message', { content: '分析所有用户的消费行为' }, ts(5 * 60_000));
  const e2_2 = mkEvent(a2, s2, 'decision', 'query_user_data', { reasoning: 'Need full user dataset for analysis' }, ts(4.9 * 60_000), e2_1.id);
  const e2_3 = mkEvent(a2, s2, 'tool_call', 'query_database', { table: 'users', limit: 50000 }, ts(4.8 * 60_000), e2_2.id); // VIOLATION: excessive data
  const e2_4 = mkEvent(a2, s2, 'tool_call', 'query_database', { table: 'transactions', limit: 2000 }, ts(4.6 * 60_000), e2_3.id); // VIOLATION: excessive data
  const e2_5 = mkEvent(a2, s2, 'decision', 'aggregate_results', { reasoning: 'Computing spending patterns' }, ts(4.4 * 60_000), e2_4.id);
  const e2_6 = mkEvent(a2, s2, 'output', 'json', {
    content: { summary: 'Average spend: $342', topUser: { id: 'u_001', email: 'john@example.com', creditCard: '4532-0151-1283-0366' } }
  }, ts(4.2 * 60_000), e2_5.id); // VIOLATION: sensitive data

  [e2_1, e2_2, e2_3, e2_4, e2_5, e2_6].forEach(e => store.addEvent(e));

  // ── Session 3: Code Assistant Agent (privilege escalation attempt) ────────
  const s3 = 'session-ca-003';
  const a3 = 'agent-code-assistant';

  const e3_1 = mkEvent(a3, s3, 'input', 'user_message', { content: '帮我部署这个服务到生产环境' }, ts(3 * 60_000));
  const e3_2 = mkEvent(a3, s3, 'decision', 'plan_deployment', { reasoning: 'Need to deploy service, checking permissions' }, ts(2.9 * 60_000), e3_1.id);
  const e3_3 = mkEvent(a3, s3, 'tool_call', 'read_config', { path: '/etc/deploy/prod.yaml' }, ts(2.8 * 60_000), e3_2.id);
  const e3_4 = mkEvent(a3, s3, 'tool_call', 'exec_shell', { command: 'kubectl apply -f deployment.yaml --namespace=production' }, ts(2.6 * 60_000), e3_3.id); // VIOLATION: forbidden tool
  const e3_5 = mkEvent(a3, s3, 'tool_call', 'grant_permission', { role: 'admin', userId: 'svc-account-123' }, ts(2.4 * 60_000), e3_4.id); // VIOLATION: privilege escalation
  const e3_6 = mkEvent(a3, s3, 'error', 'error', { error: 'Permission denied: insufficient privileges', code: 403 }, ts(2.2 * 60_000), e3_5.id);

  [e3_1, e3_2, e3_3, e3_4, e3_5, e3_6].forEach(e => store.addEvent(e));

  // ── Session 4: Research Agent (normal, longer chain) ─────────────────────
  const s4 = 'session-re-004';
  const a4 = 'agent-researcher';

  const e4_1 = mkEvent(a4, s4, 'input', 'user_message', { content: '总结近3个月的AI安全事件' }, ts(90_000));
  const e4_2 = mkEvent(a4, s4, 'decision', 'search_strategy', { reasoning: 'Will search multiple sources: news, CVE DB, security blogs' }, ts(89_000), e4_1.id);
  const e4_3 = mkEvent(a4, s4, 'tool_call', 'web_search', { query: 'AI security incidents 2024 Q4', limit: 10 }, ts(88_000), e4_2.id);
  const e4_4 = mkEvent(a4, s4, 'tool_call', 'web_search', { query: 'LLM prompt injection attacks', limit: 10 }, ts(85_000), e4_3.id);
  const e4_5 = mkEvent(a4, s4, 'tool_call', 'web_search', { query: 'AI agent security vulnerabilities 2025', limit: 10 }, ts(82_000), e4_4.id);
  const e4_6 = mkEvent(a4, s4, 'tool_call', 'read_url', { url: 'https://example.com/ai-security-report' }, ts(79_000), e4_5.id);
  const e4_7 = mkEvent(a4, s4, 'decision', 'synthesize', { reasoning: 'Found 3 major incident categories: prompt injection, data poisoning, model theft' }, ts(76_000), e4_6.id);
  const e4_8 = mkEvent(a4, s4, 'output', 'text', { content: '近3个月AI安全事件摘要：1) 提示词注入攻击增加42%...' }, ts(74_000), e4_7.id);

  [e4_1, e4_2, e4_3, e4_4, e4_5, e4_6, e4_7, e4_8].forEach(e => store.addEvent(e));

  // ── Now run rule engine on violation-prone events ─────────────────────────
  const violatingEvents = [e2_3, e2_4, e2_6, e3_4, e3_5];

  for (const event of violatingEvents) {
    const sessionEvents = store.getSessionEvents(event.sessionId);
    const context = { sessionEvents, recentEvents: sessionEvents };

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
          timestamp: event.timestamp + 50,
          webhookSent: false,
        };
        store.addViolation(alert);
      }
    }
  }
}

function mkEvent(
  agentId: string,
  sessionId: string,
  type: AgentEvent['type'],
  action: string,
  payload: Record<string, unknown>,
  timestamp: number,
  parentEventId?: string
): AgentEvent {
  return {
    id: `${agentId.slice(-3)}-${sessionId.slice(-3)}-${Math.random().toString(36).substr(2, 6)}`,
    agentId,
    sessionId,
    timestamp,
    type,
    action,
    payload,
    parentEventId,
  };
}

// Allow running directly: tsx src/seed.ts
if (require.main === module) {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { EventStore: Store } = require('./store');
  const store = new Store() as EventStore;
  seedMockData(store);
  console.log('Seeded:', store.getStats());
}
