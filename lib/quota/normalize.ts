export const QUOTA_SOURCES = ['measured', 'provider-reported', 'estimated', 'unavailable'] as const;
export const QUOTA_STATUSES = ['fresh', 'stale', 'unavailable', 'unsupported', 'contradictory'] as const;

export type QuotaSource = (typeof QUOTA_SOURCES)[number];
export type QuotaStatus = (typeof QUOTA_STATUSES)[number];
export type QuotaAlertKind = 'pre-exhaustion' | 'exhaustion';

export function alertDedupeKey(agentId: string, observation: Pick<NormalizedQuota, 'provider' | 'accountRef' | 'quotaWindow' | 'quotaScope' | 'resetAt' | 'observedAt'>, kind: QuotaAlertKind): string {
  const resetFingerprint = observation.resetAt?.toISOString() ?? observation.observedAt.toISOString().slice(0, 10);
  const ownerFingerprint = observation.quotaScope === 'shared-account' && observation.accountRef
    ? `shared:${observation.provider}:${observation.accountRef}`
    : `agent:${agentId}`;
  return [ownerFingerprint, observation.provider, observation.quotaWindow, observation.quotaScope, kind, resetFingerprint].join('|');
}

export function quotaAlertKind(observation: Pick<NormalizedQuota, 'remaining' | 'limit' | 'status' | 'source'>): QuotaAlertKind | null {
  if (observation.status !== 'fresh' || observation.remaining === null || !['measured', 'provider-reported'].includes(observation.source)) return null;
  if (observation.remaining === 0) return 'exhaustion';
  if (observation.limit !== null && observation.limit > 0 && observation.remaining / observation.limit <= 0.2) return 'pre-exhaustion';
  return null;
}

export interface QuotaInput {
  agentName: string;
  project?: string;
  provider: string;
  accountRef?: string;
  model?: string;
  quotaWindow: string;
  quotaScope: string;
  remaining?: number | null;
  limit?: number | null;
  resetAt?: string | null;
  observedAt?: string;
  providerObservedAt?: string | null;
  source: QuotaSource;
  status?: Extract<QuotaStatus, 'unavailable' | 'unsupported'>;
  errorCode?: string;
  errorMessage?: string;
  idempotencyKey: string;
  metadata?: Record<string, unknown>;
}

export interface NormalizedQuota {
  provider: string;
  accountRef: string | null;
  model: string | null;
  quotaWindow: string;
  quotaScope: string;
  remaining: number | null;
  limit: number | null;
  resetAt: Date | null;
  status: QuotaStatus;
  source: QuotaSource;
  observedAt: Date;
  providerObservedAt: Date | null;
  errorCode: string | null;
  errorMessage: string | null;
  idempotencyKey: string;
  metadata: Record<string, unknown> | null;
}

function boundedText(value: unknown, field: string, max: number): string | null {
  if (value == null || value === '') return null;
  if (typeof value !== 'string' || value.length > max || /[\u0000-\u001f]/.test(value)) throw new Error(`${field} is invalid`);
  return value;
}

function finiteNumber(value: unknown, field: string): number | null {
  if (value == null) return null;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw new Error(`${field} must be a non-negative finite number`);
  return value;
}

function parseDate(value: unknown, field: string, required: boolean): Date | null {
  if (value == null || value === '') {
    if (required) throw new Error(`${field} is required`);
    return null;
  }
  if (typeof value !== 'string') throw new Error(`${field} is invalid`);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error(`${field} is invalid`);
  return date;
}

export function normalizeQuotaObservation(input: QuotaInput, now = new Date()): NormalizedQuota {
  const provider = boundedText(input.provider, 'provider', 80);
  const quotaWindow = boundedText(input.quotaWindow, 'quotaWindow', 80);
  const quotaScope = boundedText(input.quotaScope, 'quotaScope', 80);
  const idempotencyKey = boundedText(input.idempotencyKey, 'idempotencyKey', 160);
  if (!provider || !quotaWindow || !quotaScope || !idempotencyKey) throw new Error('provider, quotaWindow, quotaScope, and idempotencyKey are required');
  if (!QUOTA_SOURCES.includes(input.source)) throw new Error('source is unsupported');
  const accountRef = boundedText(input.accountRef, 'accountRef', 120);
  if (accountRef && /(bearer|sk-|api[_-]?key|secret|password|token)/i.test(accountRef)) throw new Error('accountRef must be a redacted identifier');
  const model = boundedText(input.model, 'model', 120);
  const errorCode = boundedText(input.errorCode, 'errorCode', 80);
  const errorMessage = boundedText(input.errorMessage, 'errorMessage', 300);
  const observedAt = parseDate(input.observedAt ?? now.toISOString(), 'observedAt', true)!;
  const providerObservedAt = parseDate(input.providerObservedAt, 'providerObservedAt', false);
  const resetAt = parseDate(input.resetAt, 'resetAt', false);
  const remaining = finiteNumber(input.remaining, 'remaining');
  const limit = finiteNumber(input.limit, 'limit');
  if (remaining !== null && limit !== null && remaining > limit) {
    return { provider, accountRef, model, quotaWindow, quotaScope, remaining, limit, resetAt, status: 'contradictory', source: input.source, observedAt, providerObservedAt, errorCode, errorMessage, idempotencyKey, metadata: input.metadata ?? null };
  }
  let status: QuotaStatus;
  if (input.status) status = input.status;
  else if (remaining === null && limit === null) status = 'unavailable';
  else if (now.getTime() - observedAt.getTime() > 15 * 60 * 1000) status = 'stale';
  else status = 'fresh';
  return { provider, accountRef, model, quotaWindow, quotaScope, remaining, limit, resetAt, status, source: input.source, observedAt, providerObservedAt, errorCode, errorMessage, idempotencyKey, metadata: input.metadata ?? null };
}
