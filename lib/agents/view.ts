export const AGENT_VIEWS = ["active", "history"] as const;

export type AgentView = (typeof AGENT_VIEWS)[number];

/**
 * Keep the agents workspace split explicit: unknown query values must never
 * widen the result set beyond the default active view.
 */
export function parseAgentView(value: string | null | undefined): AgentView {
  return value === "history" ? "history" : "active";
}
