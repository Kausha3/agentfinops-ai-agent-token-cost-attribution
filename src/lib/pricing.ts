import type { Vendor } from "@/lib/types";

type Price = {
  inputPerMillion: number;
  outputPerMillion: number;
  cacheReadPerMillion?: number;
  cacheWritePerMillion?: number;
};

const PRICES: Record<string, Price> = {
  "anthropic:claude-opus-4.6": {
    inputPerMillion: 15,
    outputPerMillion: 75,
    cacheReadPerMillion: 1.5,
    cacheWritePerMillion: 18.75
  },
  "anthropic:claude-sonnet-4.5": {
    inputPerMillion: 3,
    outputPerMillion: 15,
    cacheReadPerMillion: 0.3,
    cacheWritePerMillion: 3.75
  },
  "openai:gpt-5.5": {
    inputPerMillion: 5,
    outputPerMillion: 20,
    cacheReadPerMillion: 0.5
  },
  "openai:gpt-5.4": {
    inputPerMillion: 2.5,
    outputPerMillion: 10,
    cacheReadPerMillion: 0.25
  },
  "bedrock:anthropic.claude-sonnet-4.5-v1": {
    inputPerMillion: 3,
    outputPerMillion: 15,
    cacheReadPerMillion: 0.3,
    cacheWritePerMillion: 3.75
  },
  "cursor:cursor-agent": {
    inputPerMillion: 3,
    outputPerMillion: 15,
    cacheReadPerMillion: 0.3
  },
  "codex:gpt-5.4": {
    inputPerMillion: 2.5,
    outputPerMillion: 10,
    cacheReadPerMillion: 0.25
  }
};

export function estimateCostUsd(input: {
  vendor: Vendor;
  model: string;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens?: number;
  cacheWriteTokens?: number;
}): number {
  const key = `${input.vendor}:${input.model}`;
  const price = PRICES[key] ?? { inputPerMillion: 3, outputPerMillion: 15 };
  const cost =
    (input.inputTokens / 1_000_000) * price.inputPerMillion +
    (input.outputTokens / 1_000_000) * price.outputPerMillion +
    ((input.cacheReadTokens ?? 0) / 1_000_000) * (price.cacheReadPerMillion ?? price.inputPerMillion) +
    ((input.cacheWriteTokens ?? 0) / 1_000_000) * (price.cacheWritePerMillion ?? price.inputPerMillion);

  return Number(cost.toFixed(4));
}
