'use client';

import { useEffect, useState } from 'react';
import { CausalGraph } from '@/components/CausalGraph';
import { EventTimeline } from '@/components/EventTimeline';
import { AlertPanel } from '@/components/AlertPanel';

interface Stats {
  totalEvents: number;
  totalAlerts: number;
  uniqueAgents: number;
  uniqueSessions: number;
  eventsByType: Record<string, number>;
}

export default function Home() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [seeded, setSeeded] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  const refresh = () => fetch('/api/stats').then((r) => r.json()).then(setStats);

  useEffect(() => { refresh(); const t = setInterval(refresh, 5000); return () => clearInterval(t); }, []);

  const seed = async () => {
    await fetch('/api/seed', { method: 'POST' });
    setSeeded(true);
    refresh();
  };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700 }}>🔍 Agent Audit</h1>
          <p style={{ color: 'var(--muted)', fontSize: 14 }}>AI Agent 合规审计平台</p>
        </div>
        {!seeded && stats?.totalEvents === 0 && (
          <button onClick={seed} style={{
            background: 'var(--accent)', color: '#fff', border: 'none', padding: '8px 16px',
            borderRadius: 8, cursor: 'pointer', fontSize: 14
          }}>
            🎲 加载演示数据
          </button>
        )}
      </header>

      {/* Stats Cards */}
      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
          {[
            { label: '总事件', value: stats.totalEvents, icon: '📊' },
            { label: '告警', value: stats.totalAlerts, icon: '🚨', danger: stats.totalAlerts > 0 },
            { label: 'Agent 数', value: stats.uniqueAgents, icon: '🤖' },
            { label: '会话数', value: stats.uniqueSessions, icon: '💬' },
          ].map(({ label, value, icon, danger }) => (
            <div key={label} className="card" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 28 }}>{icon}</div>
              <div style={{ fontSize: 28, fontWeight: 700, color: danger ? 'var(--danger)' : 'var(--text)' }}>{value}</div>
              <div style={{ color: 'var(--muted)', fontSize: 13 }}>{label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Alerts */}
      <AlertPanel />

      {/* Main Content */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 16 }}>
        <div className="card">
          <h2 style={{ fontSize: 16, marginBottom: 12 }}>📋 事件时间线</h2>
          <EventTimeline onSelect={setSelectedEventId} />
        </div>
        <div className="card">
          <h2 style={{ fontSize: 16, marginBottom: 12 }}>🔗 因果链可视化</h2>
          <CausalGraph eventId={selectedEventId} />
        </div>
      </div>
    </div>
  );
}
