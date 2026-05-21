import type { ConnectorHealth, SpendEvent, UsageConnector } from "@/lib/types";

export class BedrockCloudWatchConnector implements UsageConnector {
  vendor = "bedrock" as const;
  label = "Amazon Bedrock Invocation Logs";

  health(): ConnectorHealth {
    const configured = Boolean(process.env.AWS_REGION && process.env.BEDROCK_LOG_GROUP_NAME);
    return {
      vendor: this.vendor,
      label: this.label,
      status: configured ? "configured" : "missing",
      detail: configured
        ? "Ready to ingest CloudWatch or S3 model invocation logs."
        : "Set AWS_REGION and BEDROCK_LOG_GROUP_NAME after enabling Bedrock invocation logging."
    };
  }

  async fetchSpend(): Promise<SpendEvent[]> {
    return [];
  }
}
