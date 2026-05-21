import type { ConnectorFetchWindow, ConnectorHealth, SpendEvent, UsageConnector } from "@/lib/types";

type OpenAICostsResponse = {
  data?: Array<{
    start_time: number;
    results?: Array<{
      amount?: {
        value?: number;
        currency?: string;
      };
      project_id?: string | null;
      line_item?: string | null;
    }>;
  }>;
};

export class OpenAIUsageConnector implements UsageConnector {
  vendor = "openai" as const;
  label = "OpenAI Organization Costs";

  health(): ConnectorHealth {
    const configured = Boolean(process.env.OPENAI_ADMIN_API_KEY);
    return {
      vendor: this.vendor,
      label: this.label,
      status: configured ? "configured" : "missing",
      detail: configured
        ? "Ready for /v1/organization/costs grouped by project or line item."
        : "Set OPENAI_ADMIN_API_KEY to import Codex and API spend."
    };
  }

  async fetchSpend(window: ConnectorFetchWindow): Promise<SpendEvent[]> {
    const apiKey = process.env.OPENAI_ADMIN_API_KEY;
    if (!apiKey) {
      return [];
    }

    const params = new URLSearchParams({
      start_time: String(Math.floor(window.from.getTime() / 1000)),
      end_time: String(Math.floor(window.to.getTime() / 1000)),
      bucket_width: "1d",
      group_by: "project_id,line_item"
    });

    const response = await fetch(`https://api.openai.com/v1/organization/costs?${params}`, {
      headers: {
        Authorization: `Bearer ${apiKey}`
      }
    });

    if (!response.ok) {
      throw new Error(`OpenAI cost report failed with ${response.status}`);
    }

    const report = (await response.json()) as OpenAICostsResponse;
    return (report.data ?? []).flatMap((bucket, bucketIndex) =>
      (bucket.results ?? []).map((result, resultIndex) => ({
        id: `openai_${bucketIndex}_${resultIndex}`,
        occurredAt: new Date(bucket.start_time * 1000).toISOString(),
        vendor: "openai",
        tool: result.line_item?.toLowerCase().includes("codex") ? "codex" : "api",
        model: result.line_item ?? "unknown",
        team: result.project_id ?? "Unallocated",
        repo: "unallocated",
        ticket: "UNALLOCATED",
        actor: "organization-costs",
        inputTokens: 0,
        outputTokens: 0,
        cacheReadTokens: 0,
        cacheWriteTokens: 0,
        requests: 0,
        costUsd: result.amount?.value ?? 0,
        source: "usage-api",
        metadata: {
          projectId: result.project_id ?? "",
          currency: result.amount?.currency ?? "usd"
        }
      }))
    );
  }
}
