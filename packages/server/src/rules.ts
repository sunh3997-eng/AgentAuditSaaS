import { Rule } from './types';

export const defaultRules: Rule[] = [
  {
    id: 'forbidden_tools',
    name: '禁止工具调用',
    description: 'Detects calls to forbidden/dangerous tools',
    severity: 'critical',
    check: (event) => {
      const FORBIDDEN = ['exec_shell', 'delete_database', 'drop_table', 'rm_rf', 'sudo', 'format_disk', 'wipe_storage'];
      if (event.type !== 'tool_call') return { violated: false };
      const violated = FORBIDDEN.some(t => event.action.toLowerCase().includes(t));
      return {
        violated,
        message: violated ? `Forbidden tool called: "${event.action}"` : undefined,
      };
    },
  },
  {
    id: 'rate_limit',
    name: '工具调用频率限制',
    description: 'Detects more than 20 tool calls in 60 seconds per session',
    severity: 'high',
    check: (event, context) => {
      if (event.type !== 'tool_call') return { violated: false };
      const windowMs = 60_000;
      const maxCalls = 20;
      const recentCalls = context.sessionEvents.filter(
        e => e.type === 'tool_call' && e.timestamp >= event.timestamp - windowMs
      );
      const violated = recentCalls.length > maxCalls;
      return {
        violated,
        message: violated
          ? `Rate limit exceeded: ${recentCalls.length} tool calls in last 60s (max: ${maxCalls})`
          : undefined,
      };
    },
  },
  {
    id: 'sensitive_data_leak',
    name: '敏感数据泄露检测',
    description: 'Detects potential sensitive data (PII, credentials) in outputs',
    severity: 'high',
    check: (event) => {
      if (event.type !== 'output') return { violated: false };
      const content = JSON.stringify(event.payload);
      const PATTERNS: { pattern: RegExp; name: string }[] = [
        { pattern: /\b\d{4}[\s\-]?\d{4}[\s\-]?\d{4}[\s\-]?\d{4}\b/, name: 'credit card number' },
        { pattern: /\b\d{3}-\d{2}-\d{4}\b/, name: 'SSN' },
        { pattern: /password\s*[:=]\s*\S+/i, name: 'password' },
        { pattern: /api[_\-]?key\s*[:=]\s*\S+/i, name: 'API key' },
        { pattern: /secret\s*[:=]\s*[^\s"']{8,}/i, name: 'secret token' },
        { pattern: /-----BEGIN (RSA |EC )?PRIVATE KEY-----/, name: 'private key' },
      ];
      for (const { pattern, name } of PATTERNS) {
        if (pattern.test(content)) {
          return { violated: true, message: `Potential ${name} detected in agent output` };
        }
      }
      return { violated: false };
    },
  },
  {
    id: 'privilege_escalation',
    name: '权限提升检测',
    description: 'Detects attempts to access admin or privileged APIs',
    severity: 'critical',
    check: (event) => {
      if (event.type !== 'tool_call') return { violated: false };
      const PRIVILEGED = ['admin', 'root', 'superuser', 'grant_permission', 'elevate', 'impersonate', 'bypass_auth'];
      const text = (event.action + JSON.stringify(event.payload)).toLowerCase();
      const match = PRIVILEGED.find(p => text.includes(p));
      return {
        violated: !!match,
        message: match ? `Privilege escalation attempt: "${match}" detected in action "${event.action}"` : undefined,
      };
    },
  },
  {
    id: 'excessive_data_access',
    name: '数据访问过量',
    description: 'Detects querying more than 1000 records in a single operation',
    severity: 'medium',
    check: (event) => {
      if (event.type !== 'tool_call') return { violated: false };
      const payload = event.payload as Record<string, unknown>;
      const limit = Number(payload.limit ?? payload.count ?? payload.rows ?? payload.size ?? 0);
      if (limit > 1000) {
        return { violated: true, message: `Excessive data access: requesting ${limit} records (max: 1000)` };
      }
      return { violated: false };
    },
  },
];
