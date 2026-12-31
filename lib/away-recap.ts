export type RecapItem = {
  id: string;
  title: string;
  detail: string;
  href: string;
  observedAt?: string | Date | null;
};

export type QuotaRecapRow = {
  id: string;
  provider: string;
  kind: string;
  quotaWindow: string;
  quotaScope: string;
  lastObservedAt: string | Date;
  agent: { id: string; name: string };
};

/** Keep the newest row for each alert identity without collapsing distinct scopes or windows. */
export function dedupeQuotaAlerts<T extends QuotaRecapRow>(rows: T[]): T[] {
  const seen = new Set<string>();
  return rows.filter((row) => {
    const key = [row.agent.id, row.provider, row.kind, row.quotaWindow, row.quotaScope].join('\\u001f');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}


export type RecapSection = {
  available: boolean;
  reason?: string;
  items: RecapItem[];
};

export type AwayRecap = {
  windowLabel: string;
  needsYou: RecapSection;
  failed: RecapSection;
  done: RecapSection;
  activityBars: number[];
};

export function activityBuckets(timestamps: Array<string | Date>, start: Date, end: Date, bucketCount = 12): number[] {
  const buckets = Array.from({ length: bucketCount }, () => 0);
  const duration = end.getTime() - start.getTime();
  if (duration <= 0) return buckets;
  for (const value of timestamps) {
    const time = new Date(value).getTime();
    if (!Number.isFinite(time) || time < start.getTime() || time > end.getTime()) continue;
    const index = Math.min(bucketCount - 1, Math.floor(((time - start.getTime()) / duration) * bucketCount));
    buckets[index] += 1;
  }
  return buckets;
}

export function buildAwayRecap(input: {
  now?: Date;
  lastOfficeVisit?: Date | null;
  needsYou?: RecapSection;
  failed?: RecapSection;
  done?: RecapSection;
  activityTimestamps?: Array<string | Date>;
}): AwayRecap {
  const now = input.now ?? new Date();
  const start = input.lastOfficeVisit ?? new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const windowLabel = input.lastOfficeVisit
    ? `Since your last Office visit (${start.toLocaleString()})`
    : 'Last 24 hours (last Office visit unavailable)';
  return {
    windowLabel,
    needsYou: input.needsYou ?? { available: false, reason: 'Needs-you telemetry unavailable', items: [] },
    failed: input.failed ?? { available: false, reason: 'Failure telemetry unavailable', items: [] },
    done: input.done ?? { available: false, reason: 'Verified completion telemetry unavailable', items: [] },
    activityBars: activityBuckets(input.activityTimestamps ?? [], start, now),
  };
}
