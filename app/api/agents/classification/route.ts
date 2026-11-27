import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { authorizeTelemetryRead } from '@/lib/security';
import { normalizeAgentClassification, AGENT_CLASSIFICATIONS } from '@/lib/phase2/classification';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await authorizeTelemetryRead(request);
  if (auth.denied) return auth.denied;
  try {
    const agents = await prisma.agent.findMany({
      where: auth.actor.agentScope ? { id: auth.actor.agentScope } : {},
      orderBy: { name: 'asc' },
      include: {
        heartbeats: { orderBy: { createdAt: 'desc' }, take: 1, select: { status: true, createdAt: true } },
        events: { orderBy: { createdAt: 'desc' }, take: 1, select: { createdAt: true } },
      },
    });
    const data = agents.map((agent) => ({
      id: agent.id,
      name: agent.name,
      type: agent.type,
      classification: normalizeAgentClassification(agent.classification),
      classificationEvidence: agent.classificationEvidence,
      connectivity: agent.heartbeats[0]?.status ?? 'unavailable',
      lastSeen: [agent.heartbeats[0]?.createdAt, agent.events[0]?.createdAt].filter(Boolean).sort((a, b) => b!.getTime() - a!.getTime())[0] ?? null,
      provenance: agent.classificationEvidence ? 'stored-record' : 'unavailable',
    }));
    const counts = Object.fromEntries(AGENT_CLASSIFICATIONS.map((classification) => [classification, data.filter((agent) => agent.classification === classification).length]));
    return NextResponse.json({ data, counts, availability: data.length ? 'available' : 'unavailable', reason: data.length ? null : 'No agent records are available' });
  } catch {
    return NextResponse.json({ error: 'Agent classification data unavailable' }, { status: 503 });
  }
}
