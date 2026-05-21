import { describe, expect, it } from "vitest";
import { applyBudgets, getChargebackLines, getOverview, groupSpend, toCsv } from "@/lib/attribution";
import type { Budget, SpendEvent } from "@/lib/types";
import { validateIngestPayload } from "@/lib/validation";

const baseEvent: SpendEvent = {
  id: "evt_test_1",
  occurredAt: "2026-05-01T12:00:00.000Z",
  vendor: "anthropic",
  tool: "claude-code",
  model: "claude-sonnet-4.5",
  team: "Platform",
  repo: "control-plane",
  ticket: "ENG-1",
  actor: "dev@example.com",
  inputTokens: 100,
  outputTokens: 50,
  cacheReadTokens: 25,
  cacheWriteTokens: 5,
  requests: 2,
  costUsd: 10,
  source: "seed"
};

describe("attribution", () => {
  it("groups spend by arbitrary owner keys", () => {
    const groups = groupSpend(
      [
        baseEvent,
        {
          ...baseEvent,
          id: "evt_test_2",
          team: "Growth",
          costUsd: 7
        }
      ],
      (event) => event.team
    );

    expect(groups).toHaveLength(2);
    expect(groups[0]).toMatchObject({ key: "Platform", spendUsd: 10, requests: 2 });
  });

  it("marks budget status from utilization", () => {
    const budgets: Budget[] = [{ ownerType: "team", owner: "Platform", limitUsd: 8 }];
    const [snapshot] = applyBudgets(groupSpend([baseEvent], (event) => event.team), budgets);

    expect(snapshot.status).toBe("over");
    expect(snapshot.utilization).toBeGreaterThan(1);
  });

  it("exports finance-ready CSV rows", () => {
    const csv = toCsv(getChargebackLines([baseEvent]));

    expect(csv).toContain("team,repo,ticket,vendor,spend_usd,requests,tokens,allocation_note");
    expect(csv).toContain("Platform,control-plane,ENG-1,anthropic,10.00,2,180");
  });

  it("builds an overview with budget and anomaly signals", () => {
    const overview = getOverview({
      from: new Date("2026-04-24T00:00:00.000Z"),
      to: new Date("2026-05-21T23:59:59.999Z"),
      connectorHealth: []
    });

    expect(overview.totals.spendUsd).toBeGreaterThan(0);
    expect(overview.byTeam.length).toBeGreaterThan(0);
    expect(overview.anomalies.length).toBeGreaterThan(0);
  });

  it("rejects invalid ingest payloads", () => {
    const result = validateIngestPayload({
      vendor: "cursor",
      tool: "cursor",
      model: "cursor-agent",
      inputTokens: -1,
      outputTokens: Number.MAX_SAFE_INTEGER,
      requests: -10,
      costUsd: -2
    });

    expect(result.ok).toBe(false);
  });

  it("accepts bounded ingest payloads", () => {
    const result = validateIngestPayload({
      vendor: "cursor",
      tool: "cursor",
      model: "cursor-agent",
      team: "Platform",
      repo: "control-plane",
      ticket: "ENG-1",
      inputTokens: 1000,
      outputTokens: 200,
      requests: 1,
      costUsd: 0.05
    });

    expect(result.ok).toBe(true);
  });
});
