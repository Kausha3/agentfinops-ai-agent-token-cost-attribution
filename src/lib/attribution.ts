import { budgets, seedSpendEvents } from "@/lib/data";
import type {
  Anomaly,
  Budget,
  BudgetSnapshot,
  ChargebackLine,
  ConnectorHealth,
  IngestUsagePayload,
  Overview,
  SpendEvent,
  SpendGroup
} from "@/lib/types";

const liveEvents: SpendEvent[] = [];

export function ingestUsageEvent(payload: IngestUsagePayload): SpendEvent {
  const now = new Date().toISOString();
  const event: SpendEvent = {
    id: `ing_${crypto.randomUUID()}`,
    occurredAt: payload.occurredAt ?? now,
    vendor: payload.vendor,
    tool: payload.tool,
    model: payload.model,
    team: payload.team ?? "Unallocated",
    repo: payload.repo ?? "unallocated",
    ticket: payload.ticket ?? "UNALLOCATED",
    actor: payload.actor ?? "unknown",
    inputTokens: payload.inputTokens ?? 0,
    outputTokens: payload.outputTokens ?? 0,
    cacheReadTokens: payload.cacheReadTokens ?? 0,
    cacheWriteTokens: payload.cacheWriteTokens ?? 0,
    requests: payload.requests ?? 1,
    costUsd: payload.costUsd ?? 0,
    source: payload.vendor === "cursor" ? "cli-shim" : "usage-api",
    metadata: payload.metadata
  };

  liveEvents.push(event);
  return event;
}

export function getSpendEvents(): SpendEvent[] {
  return [...seedSpendEvents(), ...liveEvents];
}

export function filterEventsByDate(events: SpendEvent[], from: Date, to: Date): SpendEvent[] {
  return events.filter((event) => {
    const occurredAt = new Date(event.occurredAt);
    return occurredAt >= from && occurredAt <= to;
  });
}

export function groupSpend(events: SpendEvent[], keySelector: (event: SpendEvent) => string): SpendGroup[] {
  const groups = new Map<string, SpendGroup>();

  for (const event of events) {
    const key = keySelector(event);
    const current =
      groups.get(key) ??
      ({
        key,
        spendUsd: 0,
        inputTokens: 0,
        outputTokens: 0,
        cacheTokens: 0,
        requests: 0,
        eventCount: 0
      } satisfies SpendGroup);

    current.spendUsd += event.costUsd;
    current.inputTokens += event.inputTokens;
    current.outputTokens += event.outputTokens;
    current.cacheTokens += event.cacheReadTokens + event.cacheWriteTokens;
    current.requests += event.requests;
    current.eventCount += 1;
    groups.set(key, current);
  }

  return [...groups.values()]
    .map((group) => ({ ...group, spendUsd: roundMoney(group.spendUsd) }))
    .sort((left, right) => right.spendUsd - left.spendUsd);
}

export function applyBudgets(groups: SpendGroup[], configuredBudgets: Budget[]): BudgetSnapshot[] {
  return groups.map((group) => {
    const budget = configuredBudgets.find((item) => item.owner === group.key);
    const budgetUsd = budget?.limitUsd ?? 1000;
    const utilization = budgetUsd === 0 ? 1 : group.spendUsd / budgetUsd;

    return {
      ...group,
      budgetUsd,
      utilization,
      status: utilization >= 1 ? "over" : utilization >= 0.75 ? "watch" : "healthy"
    };
  });
}

export function getOverview(input?: {
  from?: Date;
  to?: Date;
  connectorHealth?: ConnectorHealth[];
}): Overview {
  const to = input?.to ?? new Date("2026-05-21T23:59:59.999Z");
  const from = input?.from ?? new Date("2026-04-24T00:00:00.000Z");
  const events = filterEventsByDate(getSpendEvents(), from, to);
  const byTeam = applyBudgets(groupSpend(events, (event) => event.team), budgets);
  const byRepo = groupSpend(events, (event) => event.repo);
  const byTicket = groupSpend(events, (event) => event.ticket);
  const byVendor = groupSpend(events, (event) => event.vendor);
  const byDay = groupSpend(events, (event) => event.occurredAt.slice(0, 10)).sort((left, right) =>
    left.key.localeCompare(right.key)
  );

  return {
    generatedAt: new Date().toISOString(),
    dateRange: {
      from: from.toISOString(),
      to: to.toISOString()
    },
    totals: {
      spendUsd: roundMoney(events.reduce((sum, event) => sum + event.costUsd, 0)),
      inputTokens: events.reduce((sum, event) => sum + event.inputTokens, 0),
      outputTokens: events.reduce((sum, event) => sum + event.outputTokens, 0),
      cacheTokens: events.reduce((sum, event) => sum + event.cacheReadTokens + event.cacheWriteTokens, 0),
      requests: events.reduce((sum, event) => sum + event.requests, 0),
      activeTeams: new Set(events.map((event) => event.team)).size,
      activeRepos: new Set(events.map((event) => event.repo)).size,
      activeTickets: new Set(events.map((event) => event.ticket)).size
    },
    byTeam,
    byRepo,
    byTicket,
    byVendor,
    byDay,
    anomalies: findAnomalies(events, byTeam),
    integrations: input?.connectorHealth ?? []
  };
}

export function getChargebackLines(events: SpendEvent[] = getSpendEvents()): ChargebackLine[] {
  const grouped = new Map<string, ChargebackLine>();

  for (const event of events) {
    const key = [event.team, event.repo, event.ticket, event.vendor].join("::");
    const current =
      grouped.get(key) ??
      ({
        team: event.team,
        repo: event.repo,
        ticket: event.ticket,
        vendor: event.vendor,
        spendUsd: 0,
        requests: 0,
        tokens: 0,
        allocationNote: event.ticket === "UNALLOCATED" ? "Needs owner mapping" : "Attributed by ticket/repo tags"
      } satisfies ChargebackLine);

    current.spendUsd += event.costUsd;
    current.requests += event.requests;
    current.tokens += event.inputTokens + event.outputTokens + event.cacheReadTokens + event.cacheWriteTokens;
    grouped.set(key, current);
  }

  return [...grouped.values()]
    .map((line) => ({ ...line, spendUsd: roundMoney(line.spendUsd) }))
    .sort((left, right) => right.spendUsd - left.spendUsd);
}

export function toCsv(lines: ChargebackLine[]): string {
  const header = ["team", "repo", "ticket", "vendor", "spend_usd", "requests", "tokens", "allocation_note"];
  const rows = lines.map((line) => [
    line.team,
    line.repo,
    line.ticket,
    line.vendor,
    line.spendUsd.toFixed(2),
    String(line.requests),
    String(line.tokens),
    line.allocationNote
  ]);

  return [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");
}

function findAnomalies(events: SpendEvent[], teams: BudgetSnapshot[]): Anomaly[] {
  const anomalies: Anomaly[] = [];
  const hotEvents = events.filter((event) => event.costUsd >= 100 || event.requests >= 75);

  for (const event of hotEvents.slice(0, 4)) {
    anomalies.push({
      id: `anom_${event.id}`,
      severity: event.costUsd >= 200 ? "high" : "medium",
      title: `${event.repo} spike on ${event.vendor}`,
      body: `${event.actor} generated ${event.requests} requests against ${event.ticket}.`,
      owner: event.team,
      spendUsd: event.costUsd
    });
  }

  for (const team of teams.filter((item) => item.status === "over")) {
    anomalies.push({
      id: `budget_${team.key}`,
      severity: "high",
      title: `${team.key} is over budget`,
      body: `${team.key} has used ${Math.round(team.utilization * 100)}% of its AI agent budget.`,
      owner: team.key,
      spendUsd: team.spendUsd
    });
  }

  return anomalies;
}

function csvCell(value: string): string {
  if (!/[",\n]/.test(value)) {
    return value;
  }

  return `"${value.replaceAll('"', '""')}"`;
}

function roundMoney(value: number): number {
  return Number(value.toFixed(2));
}
