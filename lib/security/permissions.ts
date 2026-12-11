// Every capability an agent credential can hold. Human operator access is not a
// permission: it comes only from the operator allowlist (see config.ts).
export const AGENT_PERMISSIONS = ['heartbeat:write', 'events:write', 'costs:write', 'telemetry:read', 'interrupts:claim'] as const;
export type AgentPermission = (typeof AGENT_PERMISSIONS)[number];

// A runtime asking to enrol may request only observer telemetry. Cost reporting
// remains a separate opt-in capability and interrupts are never enrollable.
export const ENROLLABLE_PERMISSIONS: readonly AgentPermission[] = ['heartbeat:write', 'events:write', 'telemetry:read'];
