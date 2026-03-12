import { ViolationAlert } from './types';

export async function sendWebhook(webhookUrl: string, alert: ViolationAlert): Promise<boolean> {
  try {
    const payload = {
      event: 'violation_detected',
      severity: alert.severity,
      rule: alert.ruleId,
      ruleName: alert.ruleName,
      message: alert.message,
      agentId: alert.agentId,
      sessionId: alert.sessionId,
      eventId: alert.eventId,
      timestamp: alert.timestamp,
      alertId: alert.id,
    };

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Agent-Audit-Event': 'violation',
        'X-Severity': alert.severity,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5000),
    });

    return response.ok;
  } catch {
    return false;
  }
}
