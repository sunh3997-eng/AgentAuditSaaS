'use client';

import { Stats } from '@/lib/api';

const CARDS = [
  { key: 'totalEvents', label: '总事件数', icon: '📋', color: 'text-blue-400' },
  { key: 'agentCount', label: 'Agent 数量', icon: '🤖', color: 'text-purple-400' },
  { key: 'sessionCount', label: '会话数', icon: '💬', color: 'text-cyan-400' },
  { key: 'totalViolations', label: '违规总数', icon: '⚠️', color: 'text-yellow-400' },
  { key: 'criticalViolations', label: '严重违规', icon: '🚨', color: 'text-red-400' },
  { key: 'eventsLast24h', label: '24h 事件', icon: '📊', color: 'text-green-400' },
] as const;

export function StatsBar({ stats }: { stats: Stats | null }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      {CARDS.map(({ key, label, icon, color }) => (
        <div
          key={key}
          className="bg-[#1a1d27] border border-[#2d3148] rounded-xl p-4 flex flex-col gap-1"
        >
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <span>{icon}</span>
            <span>{label}</span>
          </div>
          <div className={`text-2xl font-bold font-mono ${color}`}>
            {stats ? stats[key].toLocaleString() : '—'}
          </div>
        </div>
      ))}
    </div>
  );
}
