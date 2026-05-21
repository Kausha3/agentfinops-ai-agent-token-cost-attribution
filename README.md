# AgentFinOps

AI agent token cost attribution and chargeback for Claude Code, Cursor, Codex, OpenAI API, and Amazon Bedrock.

This project is not affiliated with Anthropic, Cursor, OpenAI, or Amazon Web Services. Product and vendor names are used descriptively for integration targets.

## What is included

- Production-shaped Next.js dashboard for team, repo, ticket, and vendor spend.
- Typed attribution engine with budget utilization, anomaly detection, and chargeback CSV export.
- Connector boundaries for Anthropic Admin API, OpenAI Organization Costs API, Bedrock invocation logs, and a Cursor CLI shim.
- Token-authenticated ingest endpoint for CLI/IDE wrappers.
- Unit tests for attribution, budget classification, overview generation, and CSV export.

## Run locally

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:3000`.

## Verify

```bash
npm run check
```

## Configure real integrations

Copy `.env.example` to `.env.local`, then set the relevant secrets:

```bash
AGENTFINOPS_API_TOKEN="replace-me"
AGENTFINOPS_DEMO_MODE="false"
ANTHROPIC_ADMIN_API_KEY=""
OPENAI_ADMIN_API_KEY=""
AWS_REGION="us-east-1"
BEDROCK_LOG_GROUP_NAME="/aws/bedrock/modelinvocations"
CURSOR_SHIM_SHARED_SECRET="replace-me"
```

The demo dashboard works without secrets. Real vendor imports require scheduled connector execution and durable storage; see [docs/architecture.md](docs/architecture.md).

## Ingest a Cursor or CLI session

```bash
AGENTFINOPS_API_TOKEN="replace-me" \
AGENTFINOPS_TEAM="Platform" \
AGENTFINOPS_REPO="control-plane" \
AGENTFINOPS_TICKET="ENG-1247" \
AGENTFINOPS_INPUT_TOKENS="120000" \
AGENTFINOPS_OUTPUT_TOKENS="42000" \
AGENTFINOPS_COST_USD="1.02" \
node scripts/cursor-shim.mjs
```

## API

- `GET /api/spend`: dashboard JSON.
- `GET /api/export/chargeback`: CSV export for finance.
- `GET /api/connectors/status`: integration readiness.
- `POST /api/ingest/usage`: token-authenticated session ingest.

## License

MIT. See [LICENSE](LICENSE).
