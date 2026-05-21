#!/usr/bin/env node

const endpoint = process.env.AGENTFINOPS_INGEST_URL ?? "http://127.0.0.1:3000/api/ingest/usage";
const token = process.env.AGENTFINOPS_API_TOKEN;

const payload = {
  vendor: "cursor",
  tool: "cursor",
  model: process.env.CURSOR_MODEL ?? "cursor-agent",
  team: process.env.AGENTFINOPS_TEAM ?? "Unallocated",
  repo: process.env.AGENTFINOPS_REPO ?? process.cwd().split("/").at(-1) ?? "unallocated",
  ticket: process.env.AGENTFINOPS_TICKET ?? "UNALLOCATED",
  actor: process.env.USER ?? "unknown",
  inputTokens: Number(process.env.AGENTFINOPS_INPUT_TOKENS ?? 0),
  outputTokens: Number(process.env.AGENTFINOPS_OUTPUT_TOKENS ?? 0),
  cacheReadTokens: Number(process.env.AGENTFINOPS_CACHE_READ_TOKENS ?? 0),
  cacheWriteTokens: Number(process.env.AGENTFINOPS_CACHE_WRITE_TOKENS ?? 0),
  requests: Number(process.env.AGENTFINOPS_REQUESTS ?? 1),
  costUsd: Number(process.env.AGENTFINOPS_COST_USD ?? 0),
  occurredAt: new Date().toISOString(),
  metadata: {
    command: process.argv.slice(2).join(" ")
  }
};

const response = await fetch(endpoint, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  },
  body: JSON.stringify(payload)
});

if (!response.ok) {
  const body = await response.text();
  throw new Error(`AgentFinOps ingest failed: ${response.status} ${body}`);
}

console.log(`Recorded Cursor session for ${payload.repo}/${payload.ticket}`);
