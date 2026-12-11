export const HEARTBEAT_FRESHNESS_MS = 60_000;

export type Freshness = 'fresh' | 'stale' | 'unavailable';

export function freshness(createdAt: Date | null, now = Date.now()): { status: Freshness; ageMs: number | null } {
  if (!createdAt) return { status: 'unavailable', ageMs: null };
  const ageMs = Math.max(0, now - createdAt.getTime());
  return { status: ageMs <= HEARTBEAT_FRESHNESS_MS ? 'fresh' : 'stale', ageMs };
}

export function resolveAgentScope(agentScope: string | null, requestedAgentId: string | null): { agentId?: string; denied: boolean } {
  if (agentScope && requestedAgentId && requestedAgentId !== agentScope) return { denied: true };
  return { agentId: agentScope ?? requestedAgentId ?? undefined, denied: false };
}

export function healthReadback(agent: {
  id: string;
  name: string;
  type: string;
  heartbeat: { status: string; createdAt: Date } | null;
  event: { type: string; createdAt: Date } | null;
}, database: 'reachable' | 'unavailable', now = Date.now()) {
  return {
    database: { status: database },
    agent: { id: agent.id, name: agent.name, type: agent.type },
    heartbeat: agent.heartbeat
      ? { status: 'available' as const, latest: agent.heartbeat, freshness: freshness(agent.heartbeat.createdAt, now) }
      : { status: 'unavailable' as const, latest: null, freshness: freshness(null, now) },
    event: agent.event
      ? { status: 'available' as const, latest: agent.event, freshness: freshness(agent.event.createdAt, now) }
      : { status: 'unavailable' as const, latest: null, freshness: freshness(null, now) },
  };
}
