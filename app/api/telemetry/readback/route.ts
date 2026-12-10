import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { authorizeTelemetryRead } from '@/lib/security';
import { healthReadback, resolveAgentScope } from '@/lib/telemetry/health';

// Read-only health/readback. Operators select an agent; agent credentials are
// always constrained to their bound agent by authorizeTelemetryRead.
export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await authorizeTelemetryRead(request);
  if (auth.denied) return auth.denied;

  const requestedAgentId = new URL(request.url).searchParams.get('agentId');
  const scope = resolveAgentScope(auth.actor.agentScope, requestedAgentId);
  if (scope.denied) return NextResponse.json({ error: 'Agent scope denied' }, { status: 403 });
  const agentId = scope.agentId;
  if (!agentId) return NextResponse.json({ error: 'agentId is required' }, { status: 400 });

  try {
    await prisma.$queryRaw`SELECT 1`;
    const agent = await prisma.agent.findUnique({
      where: { id: agentId },
      select: {
        id: true, name: true, type: true,
        heartbeats: { orderBy: { createdAt: 'desc' }, take: 10 },
        events: { orderBy: { createdAt: 'desc' }, take: 25 },
      },
    });
    if (!agent) return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
    const health = healthReadback({
      ...agent,
      heartbeat: agent.heartbeats[0] ? { status: agent.heartbeats[0].status, createdAt: agent.heartbeats[0].createdAt } : null,
      event: agent.events[0] ? { type: agent.events[0].type, createdAt: agent.events[0].createdAt } : null,
    }, 'reachable');
    return NextResponse.json({
      ...health,
      heartbeats: agent.heartbeats,
      events: agent.events,
    });
  } catch (error) {
    console.error('Telemetry health readback error:', error);
    return NextResponse.json({ database: { status: 'unavailable', error: 'database_unavailable' }, agent: { status: 'unavailable' }, heartbeat: { status: 'unavailable' }, event: { status: 'unavailable' } }, { status: 503 });
  }
}
