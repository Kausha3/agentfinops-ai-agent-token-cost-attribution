import { NextResponse } from "next/server";
import { getOverview } from "@/lib/attribution";
import { getConnectorHealth } from "@/lib/connectors";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const from = parseDate(url.searchParams.get("from"));
  const to = parseDate(url.searchParams.get("to"));

  return NextResponse.json(
    getOverview({
      from,
      to,
      connectorHealth: getConnectorHealth()
    })
  );
}

function parseDate(value: string | null): Date | undefined {
  if (!value) {
    return undefined;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}
