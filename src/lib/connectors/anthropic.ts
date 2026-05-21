import type { ConnectorFetchWindow, ConnectorHealth, SpendEvent, UsageConnector } from "@/lib/types";

type AnthropicCostReport = {
  data?: Array<{
    starting_at: string;
    results?: Array<{
      amount?: string;
      currency?: string;
      description?: string | null;
      model?: string | null;
      workspace_id?: string | null;
    }>;
  }>;
};

export class AnthropicAdminConnector implements UsageConnector {
  vendor = "anthropic" as const;
  label = "Anthropic Admin API";

  health(): ConnectorHealth {
    const configured = Boolean(process.env.ANTHROPIC_ADMIN_API_KEY);
    return {
      vendor: this.vendor,
      label: this.label,
      status: configured ? "configured" : "missing",
      detail: configured
        ? "Ready for /v1/organizations/cost_report and Claude Code usage reports."
        : "Set ANTHROPIC_ADMIN_API_KEY to reconcile workspace-level spend."
    };
  }

  async fetchSpend(window: ConnectorFetchWindow): Promise<SpendEvent[]> {
    const apiKey = process.env.ANTHROPIC_ADMIN_API_KEY;
    if (!apiKey) {
      return [];
    }

    const params = new URLSearchParams({
      starting_at: window.from.toISOString(),
      ending_at: window.to.toISOString(),
      bucket_width: "1d"
    });
    params.append("group_by[]", "workspace_id");
    params.append("group_by[]", "description");

    const response = await fetch(`https://api.anthropic.com/v1/organizations/cost_report?${params}`, {
      headers: {
        "anthropic-version": "2023-06-01",
        "x-api-key": apiKey
      }
    });

    if (!response.ok) {
      throw new Error(`Anthropic cost report failed with ${response.status}`);
    }

    const report = (await response.json()) as AnthropicCostReport;
    return (report.data ?? []).flatMap((bucket, bucketIndex) =>
      (bucket.results ?? []).map((result, resultIndex) => ({
        id: `anthropic_${bucketIndex}_${resultIndex}`,
        occurredAt: bucket.starting_at,
        vendor: "anthropic",
        tool: result.description?.toLowerCase().includes("claude code") ? "claude-code" : "api",
        model: result.model ?? "unknown",
        team: result.workspace_id ?? "Unallocated",
        repo: "unallocated",
        ticket: "UNALLOCATED",
        actor: "admin-api",
        workspaceId: result.workspace_id ?? undefined,
        inputTokens: 0,
        outputTokens: 0,
        cacheReadTokens: 0,
        cacheWriteTokens: 0,
        requests: 0,
        costUsd: Number(result.amount ?? 0) / 100,
        source: "admin-api",
        metadata: {
          description: result.description ?? "",
          currency: result.currency ?? "USD"
        }
      }))
    );
  }
}
