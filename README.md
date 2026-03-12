# 🔍 AgentAuditSaaS — AI Agent 合规审计平台

为企业 AI Agent 提供标准化行为审计和合规报告。

## 🎯 核心功能

- **Agent 行为事件自动采集 SDK** — 轻量级 TypeScript SDK，自动捕获 Agent 的工具调用、决策和输出
- **因果链可视化回溯** — 基于 React Flow 的因果关系图，追踪每个 Agent 行为的上下游关系
- **越权行为实时检测与告警** — 规则引擎实时检测被禁止操作和速率异常，支持 Webhook 告警

## 🏗️ 架构

```
agent-audit-saas/
├── packages/
│   ├── sdk/        # @agent-audit/sdk — 事件采集 SDK
│   └── server/     # @agent-audit/server — 事件存储 + 审计引擎
└── apps/
    └── dashboard/  # Next.js 审计仪表盘
```

**技术栈:** Event Sourcing + 因果推理图 + LLM 分类器 + Next.js Dashboard

## 🚀 快速开始

```bash
npm install
npm run dev
```

- 审计服务: http://localhost:4100
- 仪表盘: http://localhost:4101

打开仪表盘后点击「加载演示数据」查看效果。

## 📦 SDK 使用

```typescript
import { AuditSDK } from '@agent-audit/sdk';

const audit = new AuditSDK({
  endpoint: 'http://localhost:4100',
  agentId: 'my-agent',
});

// 记录事件
audit.capture('tool_call', 'web_search', { input: { query: 'test' } });

// 包装工具调用（自动记录输入/输出/耗时）
const result = await audit.wrapToolCall('search', () => mySearchTool('query'));

// 清理
audit.destroy();
```

## 🔒 审计规则

通过 API 配置规则：

```bash
curl -X POST http://localhost:4100/api/rules \
  -H 'Content-Type: application/json' \
  -d '{"blockedActions": ["delete_all"], "maxCallsPerMinute": 50, "webhookUrl": "https://hooks.slack.com/..."}'
```

## 💰 商业模式

按 Agent 数量（基础费）+ 审计事件量（用量费）的 SaaS 订阅模式。

## 📄 License

MIT
