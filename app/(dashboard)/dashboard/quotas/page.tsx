'use client';

import { useEffect, useState } from 'react';
import styles from './page.module.css';

type Observation = { id: string; agentName: string; project: string | null; provider: string; accountRef: string | null; model: string | null; quotaWindow: string; quotaScope: string; remaining: number | null; limit: number | null; resetAt: string | null; status: string; source: string; observedAt: string; errorCode: string | null; errorMessage: string | null; alerts: { kind: string; quotaScope: string; occurrences: number; lastObservedAt: string }[] };

export default function QuotasPage() {
  const [rows, setRows] = useState<Observation[]>([]);
  const [error, setError] = useState('');
  useEffect(() => { fetch('/api/ingest/quota?limit=100').then(async (response) => { if (!response.ok) throw new Error('quota observations unavailable'); setRows(await response.json()); }).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'quota observations unavailable')); }, []);
  return <div className={styles.container}><header><h1>Provider quota observability</h1><p>Read-only provider-reported limits, capacity, and freshness. Missing data is not exhaustion.</p></header>{error && <p className={styles.error}>{error}</p>}<section className={styles.card}><h2>Recent observations</h2>{rows.length === 0 && !error && <p className={styles.muted}>No quota observations have been ingested.</p>}<div className={styles.list}>{rows.map((row) => <article className={styles.row} key={row.id}><div><strong>{row.agentName}</strong><span>{row.project ?? 'unscoped'} · {row.provider} · {row.quotaWindow} · {row.quotaScope}</span><small>{row.model ?? 'model unavailable'} · {row.accountRef ?? 'account unavailable'} · {new Date(row.observedAt).toLocaleString()}</small></div><div className={styles.value}><strong className={`${styles.status} ${styles[row.status] ?? ''}`}>{row.status}</strong><span>{row.remaining === null ? 'remaining unavailable' : `${row.remaining}${row.limit === null ? '' : ` / ${row.limit}`}`}</span>{row.resetAt && <small>reset {new Date(row.resetAt).toLocaleString()}</small>}{row.errorCode && <small>{row.errorCode}: {row.errorMessage ?? 'provider error'}</small>}{row.alerts.map((alert) => <small key={alert.kind} className={styles.alert}>{alert.quotaScope === 'shared-account' ? 'shared account' : 'individual agent'} {alert.kind} alert · {alert.occurrences} observation{alert.occurrences === 1 ? '' : 's'}</small>)}</div></article>)}</div></section></div>;
}
