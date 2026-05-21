# AgentFinOps Architecture

AgentFinOps attributes AI agent spend to the units finance and platform engineering actually manage: team, repository, ticket, vendor, and actor.

## MVP surfaces

- Dashboard: budget burn, vendor split, anomalies, connector readiness, and chargeback ledger.
- API: `/api/spend`, `/api/export/chargeback`, `/api/ingest/usage`, `/api/connectors/status`.
- Connectors: Anthropic Admin API, OpenAI Organization Costs API, Bedrock invocation logging, and Cursor shim ingestion.
- Finance workflow: CSV chargeback export with team/repo/ticket/vendor allocation.

## Attribution model

Every usage event must carry:

- `team`: cost center or platform team.
- `repo`: repository or service name.
- `ticket`: Jira/Linear/GitHub issue key.
- `vendor`: Anthropic, OpenAI, Bedrock, Cursor, or Codex.
- `actor`: user, API key, service account, or local shim user.

Native vendor APIs rarely provide all fields in one place. AgentFinOps reconciles provider billing reports with local tags captured from CLI wrappers, repo metadata, API keys, and workspace mappings.

## Production hardening checklist

- Replace the in-memory event list with Postgres or warehouse storage before multi-user deployment.
- Put `/api/ingest/usage` behind a managed auth provider or gateway token rotation.
- Add an hourly ingestion job for configured connectors.
- Store vendor credentials in a secrets manager, never in committed files.
- Add workspace/project-to-team mappings for Anthropic and OpenAI imports.
- Enable Bedrock model invocation logging to CloudWatch or S3 before importing AWS spend.
- Emit Slack alerts for anomaly and budget transitions.

## Source references

- Anthropic Admin Cost Report: https://platform.claude.com/docs/en/manage-claude/usage-cost-api
- OpenAI Organization Costs API: https://platform.openai.com/docs/api-reference/usage/costs
- Amazon Bedrock invocation logging: https://docs.aws.amazon.com/bedrock/latest/userguide/model-invocation-logging.html
- CloudWatch model invocation metrics: https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/model-invocations.html
