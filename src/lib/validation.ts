import type { AgentTool, IngestUsagePayload, Vendor } from "@/lib/types";

const vendors: Vendor[] = ["anthropic", "openai", "bedrock", "cursor", "codex"];
const tools: AgentTool[] = ["claude-code", "cursor", "codex", "bedrock-agent", "api"];
const numericFields = [
  "inputTokens",
  "outputTokens",
  "cacheReadTokens",
  "cacheWriteTokens",
  "requests"
] as const;

export function validateIngestPayload(value: unknown): {
  ok: true;
  payload: IngestUsagePayload;
} | {
  ok: false;
  errors: string[];
} {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ok: false, errors: ["body must be a JSON object"] };
  }

  const input = value as Partial<IngestUsagePayload>;
  const errors: string[] = [];

  if (!input.vendor || !vendors.includes(input.vendor)) {
    errors.push("vendor must be one of anthropic, openai, bedrock, cursor, codex");
  }

  if (!input.tool || !tools.includes(input.tool)) {
    errors.push("tool must be one of claude-code, cursor, codex, bedrock-agent, api");
  }

  if (!isReasonableString(input.model, 1, 160)) {
    errors.push("model is required and must be at most 160 characters");
  }

  for (const field of numericFields) {
    const numberValue = input[field];
    if (numberValue !== undefined && !isSafeNonNegativeNumber(numberValue)) {
      errors.push(`${field} must be a finite non-negative safe number`);
    }
  }

  if (input.costUsd !== undefined && !isSafeNonNegativeMoney(input.costUsd)) {
    errors.push("costUsd must be a finite non-negative number");
  }

  for (const field of ["team", "repo", "ticket", "actor"] as const) {
    const stringValue = input[field];
    if (stringValue !== undefined && !isReasonableString(stringValue, 1, 200)) {
      errors.push(`${field} must be a non-empty string under 200 characters`);
    }
  }

  if (input.occurredAt !== undefined) {
    const parsed = new Date(input.occurredAt);
    if (Number.isNaN(parsed.getTime())) {
      errors.push("occurredAt must be an ISO-compatible date");
    }
  }

  if (input.metadata !== undefined) {
    if (!input.metadata || typeof input.metadata !== "object" || Array.isArray(input.metadata)) {
      errors.push("metadata must be an object");
    } else if (Object.keys(input.metadata).length > 50) {
      errors.push("metadata cannot contain more than 50 keys");
    } else {
      for (const [key, metadataValue] of Object.entries(input.metadata)) {
        if (!isReasonableString(key, 1, 80) || !isReasonableString(metadataValue, 0, 500)) {
          errors.push("metadata keys and values must be bounded strings");
          break;
        }
      }
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, payload: input as IngestUsagePayload };
}

function isSafeNonNegativeNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && Number.isSafeInteger(value) && value >= 0;
}

function isSafeNonNegativeMoney(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= Number.MAX_SAFE_INTEGER;
}

function isReasonableString(value: unknown, minLength: number, maxLength: number): value is string {
  return typeof value === "string" && value.length >= minLength && value.length <= maxLength;
}
