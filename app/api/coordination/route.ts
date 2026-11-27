import { NextRequest, NextResponse } from "next/server";
import { listCoordination } from "@/lib/phase2/queries";
import { authorizeTelemetryRead } from "@/lib/security";
import { observationResponse } from "@/lib/phase2/http";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await authorizeTelemetryRead(request);
  if (auth.denied) return auth.denied;
  try { return observationResponse(await listCoordination()); }
  catch { return NextResponse.json({ error: "Coordination data unavailable" }, { status: 503 }); }
}

