import { NextResponse } from "next/server";
import { getConnectorHealth } from "@/lib/connectors";

export async function GET() {
  return NextResponse.json({ integrations: getConnectorHealth() });
}
