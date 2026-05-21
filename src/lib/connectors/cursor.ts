import type { ConnectorHealth, SpendEvent, UsageConnector } from "@/lib/types";

export class CursorShimConnector implements UsageConnector {
  vendor = "cursor" as const;
  label = "Cursor CLI Shim";

  health(): ConnectorHealth {
    const configured = Boolean(process.env.CURSOR_SHIM_SHARED_SECRET);
    return {
      vendor: this.vendor,
      label: this.label,
      status: configured ? "shim" : "missing",
      detail: configured
        ? "Accepting signed session events from local Cursor wrappers."
        : "Set CURSOR_SHIM_SHARED_SECRET and post sessions to /api/ingest/usage."
    };
  }

  async fetchSpend(): Promise<SpendEvent[]> {
    return [];
  }
}
