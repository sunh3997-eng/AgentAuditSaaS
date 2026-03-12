'use client';
import { useEffect, useState } from 'react';

interface AuditEvent {
  id: string; agentId: string; sessionId: string; timestamp: string;
  type: string; action: string; parentEventId?: string;
}

const typeBadge: Record<string, string> = {
  tool_call: 'badge-info', decision: 'badge-warning',
  output: 'badge-success', error: 'badge-danger', permission_check: 'badge-info',
};

export function EventTimeline({ onSelect }: { onSelect: (id: string) => void }) {
  const [events, setEvents] = useState<AuditEvent[]>([]);

  useEffect(() => {
    const load = () => fetch('/api/events?limit=50').then(r => r.json()).then(d => setEvents(d.events || []));
    load(); const t = setInterval(load, 5000); return () => clearInterval(t);
  }, []);

  return (
    <div style={{ maxHeight: 500, overflowY: 'auto' }}>
      {events.length === 0 && <p style={{ color: 'var(--muted)', textAlign: 'center', padding: 40 }}>暂无事件数据</p>}
      {events.map((e) => (
        <div key={e.id} onClick={() => onSelect(e.id)} style={{
          padding: '10px 12px', borderBottom: '1px solid var(--border)', cursor: 'pointer',
          display: 'flex', gap: 10, alignItems: 'center', fontSize: 13,
        }}>
          <span className={`badge ${typeBadge[e.type] || 'badge-info'}`}>{e.type}</span>
          <span style={{ flex: 1, fontFamily: 'monospace' }}>{e.action}</span>
          <span style={{ color: 'var(--muted)', fontSize: 11 }}>{e.agentId}</span>
          <span style={{ color: 'var(--muted)', fontSize: 11 }}>{new Date(e.timestamp).toLocaleTimeString()}</span>
        </div>
      ))}
    </div>
  );
}
