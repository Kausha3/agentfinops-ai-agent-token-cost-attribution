import { NextResponse } from "next/server";
import { ingestUsageEvent } from "@/lib/attribution";
import { requireApiToken } from "@/lib/auth";
import { validateIngestPayload } from "@/lib/validation";

export async function POST(request: Request) {
  const authError = requireApiToken(request);
  if (authError) {
    return authError;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }

  const result = validateIngestPayload(body);
  if (!result.ok) {
    return NextResponse.json({ error: "Invalid usage payload", details: result.errors }, { status: 400 });
  }

  const event = ingestUsageEvent(result.payload);
  return NextResponse.json({ event }, { status: 201 });
}
