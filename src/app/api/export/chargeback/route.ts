import { toCsv, getChargebackLines } from "@/lib/attribution";

export async function GET() {
  return new Response(toCsv(getChargebackLines()), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=agentfinops-chargeback.csv"
    }
  });
}
