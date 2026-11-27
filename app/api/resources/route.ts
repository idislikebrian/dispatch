import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { authorizeTelemetryRead } from "@/lib/security";
import { observationResponse } from "@/lib/phase2/http";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await authorizeTelemetryRead(request);
  if (auth.denied) return auth.denied;
  try {
    const data = await prisma.resourceHealthSnapshot.findMany({ orderBy: { observedAt: "desc" }, take: 100 });
    return observationResponse(data);
  } catch {
    return NextResponse.json({ error: "Resource-health data unavailable" }, { status: 503 });
  }
}

