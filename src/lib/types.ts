export type Vendor = "anthropic" | "openai" | "bedrock" | "cursor" | "codex";

export type AgentTool = "claude-code" | "cursor" | "codex" | "bedrock-agent" | "api";

export type BudgetStatus = "healthy" | "watch" | "over";

export type IntegrationStatus = "configured" | "missing" | "shim";

export interface SpendEvent {
  id: string;
  occurredAt: string;
  vendor: Vendor;
  tool: AgentTool;
  model: string;
  team: string;
  repo: string;
  ticket: string;
  actor: string;
  workspaceId?: string;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  requests: number;
  costUsd: number;
  source: "admin-api" | "usage-api" | "cloudwatch" | "cli-shim" | "seed";
  metadata?: Record<string, string>;
}

export interface Budget {
  ownerType: "team" | "repo" | "ticket";
  owner: string;
  limitUsd: number;
}

export interface SpendGroup {
  key: string;
  spendUsd: number;
  inputTokens: number;
  outputTokens: number;
  cacheTokens: number;
  requests: number;
  eventCount: number;
}

export interface BudgetSnapshot extends SpendGroup {
  budgetUsd: number;
  utilization: number;
  status: BudgetStatus;
}

export interface Anomaly {
  id: string;
  severity: "medium" | "high";
  title: string;
  body: string;
  owner: string;
  spendUsd: number;
}

export interface Overview {
  generatedAt: string;
  dateRange: {
    from: string;
    to: string;
  };
  totals: {
    spendUsd: number;
    inputTokens: number;
    outputTokens: number;
    cacheTokens: number;
    requests: number;
    activeTeams: number;
    activeRepos: number;
    activeTickets: number;
  };
  byTeam: BudgetSnapshot[];
  byRepo: SpendGroup[];
  byTicket: SpendGroup[];
  byVendor: SpendGroup[];
  byDay: SpendGroup[];
  anomalies: Anomaly[];
  integrations: ConnectorHealth[];
}

export interface ChargebackLine {
  team: string;
  repo: string;
  ticket: string;
  vendor: Vendor;
  spendUsd: number;
  requests: number;
  tokens: number;
  allocationNote: string;
}

export interface ConnectorHealth {
  vendor: Vendor;
  label: string;
  status: IntegrationStatus;
  detail: string;
}

export interface ConnectorFetchWindow {
  from: Date;
  to: Date;
}

export interface UsageConnector {
  vendor: Vendor;
  label: string;
  health(): ConnectorHealth;
  fetchSpend(window: ConnectorFetchWindow): Promise<SpendEvent[]>;
}

export interface IngestUsagePayload {
  vendor: Vendor;
  tool: AgentTool;
  model: string;
  team?: string;
  repo?: string;
  ticket?: string;
  actor?: string;
  inputTokens?: number;
  outputTokens?: number;
  cacheReadTokens?: number;
  cacheWriteTokens?: number;
  requests?: number;
  costUsd?: number;
  occurredAt?: string;
  metadata?: Record<string, string>;
}
