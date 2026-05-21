import { estimateCostUsd } from "@/lib/pricing";
import type { Budget, SpendEvent } from "@/lib/types";

const teams = ["Platform", "Growth", "Payments", "Infra", "Support"];
const repos = ["control-plane", "web-app", "billing-api", "infra-live", "support-copilot"];
const tickets = ["ENG-1247", "ENG-1290", "PAY-472", "INF-930", "SUP-218", "GRO-613"];
const actors = ["nora@acme.dev", "ravi@acme.dev", "mei@acme.dev", "diego@acme.dev", "sam@acme.dev"];

const vendorModels = [
  { vendor: "anthropic", tool: "claude-code", model: "claude-sonnet-4.5", source: "admin-api" },
  { vendor: "openai", tool: "codex", model: "gpt-5.4", source: "usage-api" },
  { vendor: "bedrock", tool: "bedrock-agent", model: "anthropic.claude-sonnet-4.5-v1", source: "cloudwatch" },
  { vendor: "cursor", tool: "cursor", model: "cursor-agent", source: "cli-shim" },
  { vendor: "codex", tool: "codex", model: "gpt-5.5", source: "usage-api" }
] as const;

export const budgets: Budget[] = [
  { ownerType: "team", owner: "Platform", limitUsd: 2500 },
  { ownerType: "team", owner: "Growth", limitUsd: 1400 },
  { ownerType: "team", owner: "Payments", limitUsd: 1800 },
  { ownerType: "team", owner: "Infra", limitUsd: 2200 },
  { ownerType: "team", owner: "Support", limitUsd: 900 },
  { ownerType: "repo", owner: "control-plane", limitUsd: 1600 },
  { ownerType: "repo", owner: "billing-api", limitUsd: 1250 }
];

export function seedSpendEvents(): SpendEvent[] {
  const today = new Date("2026-05-21T12:00:00.000Z");
  const events: SpendEvent[] = [];

  for (let day = 0; day < 28; day += 1) {
    for (let i = 0; i < 7; i += 1) {
      const profile = vendorModels[(day + i) % vendorModels.length];
      const team = teams[(day + i * 2) % teams.length];
      const repo = repos[(day * 2 + i) % repos.length];
      const ticket = tickets[(day + i * 3) % tickets.length];
      const burst = team === "Platform" && day > 20 ? 2.2 : 1;
      const inputTokens = Math.round((110_000 + day * 4200 + i * 19_500) * burst);
      const outputTokens = Math.round((38_000 + day * 1800 + i * 8700) * burst);
      const cacheReadTokens = Math.round((22_000 + i * 6000) * burst);
      const cacheWriteTokens = Math.round((6500 + day * 400) * burst);
      const costUsd = estimateCostUsd({
        vendor: profile.vendor,
        model: profile.model,
        inputTokens,
        outputTokens,
        cacheReadTokens,
        cacheWriteTokens
      });
      const occurredAt = new Date(today);
      occurredAt.setUTCDate(today.getUTCDate() - day);
      occurredAt.setUTCHours(9 + (i % 9), i * 7, 0, 0);

      events.push({
        id: `evt_${day}_${i}`,
        occurredAt: occurredAt.toISOString(),
        vendor: profile.vendor,
        tool: profile.tool,
        model: profile.model,
        team,
        repo,
        ticket,
        actor: actors[(day + i) % actors.length],
        workspaceId: `wrk_${team.toLowerCase()}`,
        inputTokens,
        outputTokens,
        cacheReadTokens,
        cacheWriteTokens,
        requests: 4 + ((day + i) % 13),
        costUsd,
        source: profile.source,
        metadata: {
          branch: day % 2 === 0 ? "main" : "feature/agent-work",
          environment: day % 3 === 0 ? "production" : "development"
        }
      });
    }
  }

  events.push({
    id: "evt_hot_loop",
    occurredAt: "2026-05-20T15:22:00.000Z",
    vendor: "anthropic",
    tool: "claude-code",
    model: "claude-opus-4.6",
    team: "Platform",
    repo: "control-plane",
    ticket: "ENG-1247",
    actor: "nora@acme.dev",
    workspaceId: "wrk_platform",
    inputTokens: 9_800_000,
    outputTokens: 1_950_000,
    cacheReadTokens: 1_500_000,
    cacheWriteTokens: 450_000,
    requests: 96,
    costUsd: estimateCostUsd({
      vendor: "anthropic",
      model: "claude-opus-4.6",
      inputTokens: 9_800_000,
      outputTokens: 1_950_000,
      cacheReadTokens: 1_500_000,
      cacheWriteTokens: 450_000
    }),
    source: "admin-api",
    metadata: {
      branch: "feature/recursive-refactor",
      environment: "development"
    }
  });

  return events;
}
