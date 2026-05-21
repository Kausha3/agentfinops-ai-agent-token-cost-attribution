import {
  AlertTriangle,
  ArrowDownToLine,
  BadgeDollarSign,
  Bell,
  CheckCircle2,
  CircleDot,
  DatabaseZap,
  GitPullRequest,
  KeyRound,
  LineChart,
  ReceiptText,
  ShieldCheck,
  Ticket,
  Wallet
} from "lucide-react";
import { getChargebackLines, getOverview } from "@/lib/attribution";
import { getConnectorHealth } from "@/lib/connectors";
import { formatCompact, formatNumber, formatUsd, percent } from "@/lib/format";
import type { BudgetSnapshot, ConnectorHealth } from "@/lib/types";

export default function Home() {
  const overview = getOverview({ connectorHealth: getConnectorHealth() });
  const chargeback = getChargebackLines().slice(0, 8);
  const maxDailySpend = Math.max(...overview.byDay.map((day) => day.spendUsd), 1);

  return (
    <main>
      <header className="topbar">
        <div>
          <p className="eyebrow">AgentFinOps</p>
          <h1>AI agent spend command center</h1>
        </div>
        <nav className="actions" aria-label="Primary actions">
          <a className="iconButton" href="/api/export/chargeback" title="Download chargeback CSV">
            <ArrowDownToLine size={18} />
            <span>CSV</span>
          </a>
          <a className="iconButton" href="/api/spend" title="Open spend API">
            <DatabaseZap size={18} />
            <span>API</span>
          </a>
        </nav>
      </header>

      <section className="overviewBand">
        <div className="summary">
          <div>
            <p className="muted">Month to date</p>
            <strong>{formatUsd(overview.totals.spendUsd)}</strong>
          </div>
          <div>
            <p className="muted">Requests</p>
            <strong>{formatNumber(overview.totals.requests)}</strong>
          </div>
          <div>
            <p className="muted">Tokens</p>
            <strong>{formatCompact(overview.totals.inputTokens + overview.totals.outputTokens + overview.totals.cacheTokens)}</strong>
          </div>
          <div>
            <p className="muted">Attribution</p>
            <strong>
              {overview.totals.activeTeams} teams / {overview.totals.activeRepos} repos
            </strong>
          </div>
        </div>
      </section>

      <section className="grid twoColumn">
        <div className="panel">
          <div className="sectionHeader">
            <div>
              <p className="eyebrow">Budgets</p>
              <h2>Team chargeback status</h2>
            </div>
            <Wallet size={22} aria-hidden="true" />
          </div>
          <div className="teamList">
            {overview.byTeam.map((team) => (
              <BudgetRow key={team.key} team={team} />
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="sectionHeader">
            <div>
              <p className="eyebrow">Trends</p>
              <h2>Daily spend</h2>
            </div>
            <LineChart size={22} aria-hidden="true" />
          </div>
          <div className="chart" aria-label="Daily spend bar chart">
            {overview.byDay.map((day) => (
              <div className="barSlot" key={day.key}>
                <span style={{ height: `${Math.max((day.spendUsd / maxDailySpend) * 100, 4)}%` }} />
                <small>{new Date(`${day.key}T00:00:00Z`).getUTCDate()}</small>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid threeColumn">
        <MetricCard icon={<BadgeDollarSign size={20} />} label="Top vendor" value={overview.byVendor[0]?.key ?? "n/a"} detail={formatUsd(overview.byVendor[0]?.spendUsd ?? 0)} />
        <MetricCard icon={<GitPullRequest size={20} />} label="Top repo" value={overview.byRepo[0]?.key ?? "n/a"} detail={formatUsd(overview.byRepo[0]?.spendUsd ?? 0)} />
        <MetricCard icon={<Ticket size={20} />} label="Top ticket" value={overview.byTicket[0]?.key ?? "n/a"} detail={formatUsd(overview.byTicket[0]?.spendUsd ?? 0)} />
      </section>

      <section className="grid twoColumn">
        <div className="panel">
          <div className="sectionHeader">
            <div>
              <p className="eyebrow">Anomalies</p>
              <h2>Needs review</h2>
            </div>
            <Bell size={22} aria-hidden="true" />
          </div>
          <div className="alertList">
            {overview.anomalies.map((anomaly) => (
              <article className={`alert ${anomaly.severity}`} key={anomaly.id}>
                <AlertTriangle size={18} />
                <div>
                  <strong>{anomaly.title}</strong>
                  <p>{anomaly.body}</p>
                </div>
                <b>{formatUsd(anomaly.spendUsd)}</b>
              </article>
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="sectionHeader">
            <div>
              <p className="eyebrow">Integrations</p>
              <h2>Connector readiness</h2>
            </div>
            <ShieldCheck size={22} aria-hidden="true" />
          </div>
          <div className="integrationList">
            {overview.integrations.map((integration) => (
              <IntegrationRow key={integration.vendor} integration={integration} />
            ))}
          </div>
        </div>
      </section>

      <section className="panel widePanel">
        <div className="sectionHeader">
          <div>
            <p className="eyebrow">Finance export</p>
            <h2>Chargeback ledger</h2>
          </div>
          <ReceiptText size={22} aria-hidden="true" />
        </div>
        <div className="tableWrap">
          <table>
            <thead>
              <tr>
                <th>Team</th>
                <th>Repo</th>
                <th>Ticket</th>
                <th>Vendor</th>
                <th>Spend</th>
                <th>Requests</th>
                <th>Tokens</th>
              </tr>
            </thead>
            <tbody>
              {chargeback.map((line) => (
                <tr key={`${line.team}-${line.repo}-${line.ticket}-${line.vendor}`}>
                  <td>{line.team}</td>
                  <td>{line.repo}</td>
                  <td>{line.ticket}</td>
                  <td>{line.vendor}</td>
                  <td>{formatUsd(line.spendUsd)}</td>
                  <td>{formatNumber(line.requests)}</td>
                  <td>{formatCompact(line.tokens)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

function BudgetRow({ team }: { team: BudgetSnapshot }) {
  return (
    <article className="budgetRow">
      <div className="rowTitle">
        <span className={`statusDot ${team.status}`} />
        <div>
          <strong>{team.key}</strong>
          <p>{formatUsd(team.spendUsd)} of {formatUsd(team.budgetUsd)}</p>
        </div>
      </div>
      <div className="progressBlock">
        <div className="progressTrack">
          <span style={{ width: `${Math.min(team.utilization * 100, 100)}%` }} />
        </div>
        <b>{percent(team.utilization)}</b>
      </div>
    </article>
  );
}

function MetricCard({ icon, label, value, detail }: { icon: React.ReactNode; label: string; value: string; detail: string }) {
  return (
    <article className="metricCard">
      <span className="metricIcon">{icon}</span>
      <p>{label}</p>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}

function IntegrationRow({ integration }: { integration: ConnectorHealth }) {
  const Icon = integration.status === "configured" ? CheckCircle2 : integration.status === "shim" ? KeyRound : CircleDot;

  return (
    <article className="integrationRow">
      <Icon size={18} />
      <div>
        <strong>{integration.label}</strong>
        <p>{integration.detail}</p>
      </div>
      <span>{integration.status}</span>
    </article>
  );
}
