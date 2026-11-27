import { NextRequest, NextResponse } from "next/server";
import { authorizeTelemetryRead } from "@/lib/security";

export async function requireTelemetryRead(request: NextRequest): Promise<NextResponse | null> {
  const auth = await authorizeTelemetryRead(request);
  if (auth.denied) return auth.denied;
  return null;
}

export function observationResponse<T>(data: T[]) {
  return NextResponse.json({
    data,
    availability: data.length > 0 ? "available" : "unavailable",
    reason: data.length > 0 ? null : "No observed records are available",
  });
}

