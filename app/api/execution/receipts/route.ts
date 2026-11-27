import { NextRequest, NextResponse } from "next/server";
import { listExecutionReceipts } from "@/lib/phase2/queries";
import { authorizeTelemetryRead } from "@/lib/security";
import { observationResponse } from "@/lib/phase2/http";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await authorizeTelemetryRead(request);
  if (auth.denied) return auth.denied;
  try { return observationResponse(await listExecutionReceipts()); }
  catch { return NextResponse.json({ error: "Execution receipt data unavailable" }, { status: 503 }); }
}

