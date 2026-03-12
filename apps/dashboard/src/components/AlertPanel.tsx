'use client';
import { useEffect, useState } from 'react';

interface Alert { id: string; eventId: string; rule: string; message: string; timestamp: string; }

export function AlertPanel() {
  const [alerts, setAlerts] = useState<Alert[]>([]);

  useEffect(() => {
    const load = () => fetch('/api/alerts').then(r => r.json()).then(d => setAlerts(d.alerts || []));
    load(); const t = setInterval(load, 5000); return () => clearInterval(t);
  }, []);

  if (alerts.length === 0) return null;

  return (
    <div className="card" style={{ borderColor: '#ef444440' }}>
      <h2 style={{ fontSize: 16, marginBottom: 12, color: 'var(--danger)' }}>🚨 安全告警 ({alerts.length})</h2>
      <div style={{ maxHeight: 200, overflowY: 'auto' }}>
        {alerts.map((a) => (
          <div key={a.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
            <span className="badge badge-danger" style={{ marginRight: 8 }}>越权</span>
            {a.message}
            <span style={{ color: 'var(--muted)', fontSize: 11, marginLeft: 8 }}>
              {new Date(a.timestamp).toLocaleTimeString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
