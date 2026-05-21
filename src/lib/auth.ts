import { NextResponse } from "next/server";

export function requireApiToken(request: Request): NextResponse | null {
  const configuredToken = process.env.AGENTFINOPS_API_TOKEN;
  const demoMode = process.env.AGENTFINOPS_DEMO_MODE !== "false";

  if (!configuredToken && demoMode) {
    return null;
  }

  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (configuredToken && supplied === configuredToken) {
    return null;
  }

  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
