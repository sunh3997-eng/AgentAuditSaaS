'use client';
import { useEffect, useState, useCallback } from 'react';
import { ReactFlow, Node, Edge, Background, Controls, MiniMap } from '@xyflow/react';
import '@xyflow/react/dist/style.css';

interface AuditEvent {
  id: string; agentId: string; type: string; action: string;
  timestamp: string; parentEventId?: string;
}

const typeColors: Record<string, string> = {
  tool_call: '#6366f1', decision: '#f59e0b', output: '#22c55e',
  error: '#ef4444', permission_check: '#8b5cf6',
};

export function CausalGraph({ eventId }: { eventId: string | null }) {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);

  useEffect(() => {
    if (!eventId) return;
    fetch(`/api/events/${eventId}/chain`)
      .then((r) => r.json())
      .then(({ chain }: { chain: AuditEvent[] }) => {
        const n: Node[] = chain.map((e, i) => ({
          id: e.id,
          position: { x: (i % 4) * 220, y: Math.floor(i / 4) * 100 },
          data: {
            label: (
              <div style={{ fontSize: 11, textAlign: 'center' }}>
                <div style={{ fontWeight: 700 }}>{e.action}</div>
                <div style={{ color: '#aaa', fontSize: 10 }}>{e.type} · {e.agentId}</div>
              </div>
            ),
          },
          style: {
            background: '#1a1a2e',
            border: `2px solid ${typeColors[e.type] || '#555'}`,
            borderRadius: 8, padding: 8, color: '#e0e0e6', width: 180,
          },
        }));
        const ed: Edge[] = chain
          .filter((e) => e.parentEventId && chain.some((c) => c.id === e.parentEventId))
          .map((e) => ({
            id: `${e.parentEventId}-${e.id}`,
            source: e.parentEventId!,
            target: e.id,
            animated: true,
            style: { stroke: '#6366f1' },
          }));
        setNodes(n);
        setEdges(ed);
      });
  }, [eventId]);

  if (!eventId) {
    return <div style={{ color: 'var(--muted)', textAlign: 'center', padding: 80 }}>← 点击左侧事件查看因果链</div>;
  }

  return (
    <div style={{ height: 450 }}>
      <ReactFlow nodes={nodes} edges={edges} fitView>
        <Background color="#1e1e2e" gap={16} />
        <Controls />
        <MiniMap style={{ background: '#0a0a0f' }} />
      </ReactFlow>
    </div>
  );
}
