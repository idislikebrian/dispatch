export const AGENT_CLASSIFICATIONS = ['persistent', 'ephemeral', 'completed', 'retired', 'unknown'] as const;
export type AgentClassification = (typeof AGENT_CLASSIFICATIONS)[number];

export function normalizeAgentClassification(value: string | null | undefined): AgentClassification {
  return AGENT_CLASSIFICATIONS.includes(value as AgentClassification) ? value as AgentClassification : 'unknown';
}
