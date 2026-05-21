const baseUrl = process.env.AGENTFINOPS_TEST_URL ?? "http://127.0.0.1:3000";

const failures = [];

function fail(name, detail) {
  failures.push({ name, detail });
}

async function request(path, options) {
  return fetch(`${baseUrl}${path}`, options);
}

async function readJson(response) {
  try {
    return await response.json();
  } catch (error) {
    fail("json-parse", `${response.url} did not return JSON: ${error.message}`);
    return undefined;
  }
}

function assert(condition, name, detail) {
  if (!condition) {
    fail(name, detail);
  }
}

const spendResponse = await request("/api/spend");
assert(spendResponse.status === 200, "spend-status", `Expected 200, got ${spendResponse.status}`);
const spend = await readJson(spendResponse);

assert(typeof spend?.totals?.spendUsd === "number" && spend.totals.spendUsd > 0, "spend-total", "Missing positive spend total");
assert(Array.isArray(spend?.byTeam) && spend.byTeam.length >= 5, "spend-teams", "Expected at least 5 team rows");
assert(Array.isArray(spend?.integrations) && spend.integrations.length === 4, "integrations", "Expected 4 integration statuses");

const invalidDateResponse = await request("/api/spend?from=not-a-date&to=also-bad");
assert(invalidDateResponse.status === 200, "invalid-date-status", `Expected invalid date fallback, got ${invalidDateResponse.status}`);

const csvResponse = await request("/api/export/chargeback");
const csv = await csvResponse.text();
assert(csvResponse.status === 200, "csv-status", `Expected 200, got ${csvResponse.status}`);
assert(csv.startsWith("team,repo,ticket,vendor,spend_usd,requests,tokens,allocation_note"), "csv-header", "Missing chargeback header");
assert(csv.split("\n").length > 50, "csv-rows", "Expected a non-trivial chargeback export");

const missingAuthResponse = await request("/api/ingest/usage", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ vendor: "cursor", tool: "cursor", model: "cursor-agent" })
});
assert([201, 401].includes(missingAuthResponse.status), "ingest-auth-mode", `Unexpected auth behavior: ${missingAuthResponse.status}`);

const missingRequiredResponse = await request("/api/ingest/usage", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ vendor: "cursor" })
});
assert(missingRequiredResponse.status === 400, "ingest-required", `Expected 400, got ${missingRequiredResponse.status}`);

const malformedJsonResponse = await request("/api/ingest/usage", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: "{"
});
assert(malformedJsonResponse.status < 500, "malformed-json", `Malformed JSON returned ${malformedJsonResponse.status}`);

const extremePayload = {
  vendor: "cursor",
  tool: "cursor",
  model: "cursor-agent",
  team: "Platform",
  repo: "control-plane",
  ticket: "ENG-9999",
  actor: "stress@example.com",
  inputTokens: -1,
  outputTokens: Number.MAX_SAFE_INTEGER,
  cacheReadTokens: 0,
  cacheWriteTokens: 0,
  requests: -50,
  costUsd: -100,
  metadata: { note: "negative and huge values should not be accepted" }
};
const extremeResponse = await request("/api/ingest/usage", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(extremePayload)
});
assert(extremeResponse.status >= 400 && extremeResponse.status < 500, "ingest-extreme-validation", `Expected validation rejection, got ${extremeResponse.status}`);

if (failures.length > 0) {
  console.error(JSON.stringify({ baseUrl, failures }, null, 2));
  process.exit(1);
}

console.log(JSON.stringify({ baseUrl, status: "passed", spendUsd: spend.totals.spendUsd, csvRows: csv.split("\n").length }, null, 2));
