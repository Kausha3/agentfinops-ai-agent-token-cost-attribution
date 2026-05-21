import { AnthropicAdminConnector } from "@/lib/connectors/anthropic";
import { BedrockCloudWatchConnector } from "@/lib/connectors/bedrock";
import { CursorShimConnector } from "@/lib/connectors/cursor";
import { OpenAIUsageConnector } from "@/lib/connectors/openai";
import type { ConnectorHealth, UsageConnector } from "@/lib/types";

export function getConnectors(): UsageConnector[] {
  return [
    new AnthropicAdminConnector(),
    new OpenAIUsageConnector(),
    new BedrockCloudWatchConnector(),
    new CursorShimConnector()
  ];
}

export function getConnectorHealth(): ConnectorHealth[] {
  return getConnectors().map((connector) => connector.health());
}
