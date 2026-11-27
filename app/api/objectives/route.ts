import { NextRequest, NextResponse } from "next/server";
import { listObjectives } from "@/lib/phase2/queries";
import { authorizeTelemetryRead } from "@/lib/security";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await authorizeTelemetryRead(request);
  if (auth.denied) return auth.denied;
  try {
    const params = request.nextUrl.searchParams;
    return NextResponse.json(await listObjectives({
      search: params.get('search') ?? undefined,
      status: params.get('status') ?? undefined,
      project: params.get('project') ?? undefined,
      cursor: params.get('cursor') ?? undefined,
      limit: params.get('limit') ? Number(params.get('limit')) : undefined,
    }));
  }
  catch { return NextResponse.json({ error: "Objective data unavailable" }, { status: 503 }); }
}

