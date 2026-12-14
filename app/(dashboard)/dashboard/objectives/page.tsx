'use client';

import { useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import styles from './page.module.css';

type Objective = { id: string; linearIdentifier: string; title: string; status: string; progress: number | null; blocker: string | null; owner: string | null; assignedAgent: string | null; project: string | null; sourceUpdatedAt: string | null; sourceUrl: string | null; receipts: Array<{ id: string; state: string; verificationState: string; evidenceRef: string | null; }>; };
type Response = { data: Objective[]; nextCursor: string | null; freshness: string; error: string | null };

export default function ObjectivesPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [project, setProject] = useState('');
  const [data, setData] = useState<Response>({ data: [], nextCursor: null, freshness: 'unavailable', error: null });
  const [loading, setLoading] = useState(true);

  async function load(cursor?: string) {
    setLoading(true);
    const params = new URLSearchParams({ limit: '25' });
    if (search) params.set('search', search);
    if (status) params.set('status', status);
    if (project) params.set('project', project);
    if (cursor) params.set('cursor', cursor);
    try {
      const response = await fetch(`/api/objectives?${params}`);
      const body = await response.json() as Response;
      setData(cursor ? { ...body, data: [...data.data, ...body.data] } : body);
    } catch {
      setData({ data: [], nextCursor: null, freshness: 'unavailable', error: 'Objective data unavailable' });
    } finally { setLoading(false); }
  }

  // `load` intentionally captures the current filters; changing any filter starts a fresh request.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void load(); }, [search, status, project]);

  return <div className={styles.container}>
    <header className={styles.header}><div><h1>Objectives</h1><p>Linear-linked objectives with observed responsibility, progress and blockers.</p></div><span className={styles.freshness}>{data.freshness}</span></header>
    <div className={styles.filters}>
      <Input aria-label="Search objectives" placeholder="Search title or issue" value={search} onChange={(event) => setSearch(event.target.value)} />
      <Input aria-label="Filter status" placeholder="Status" value={status} onChange={(event) => setStatus(event.target.value)} />
      <Input aria-label="Filter project" placeholder="Project" value={project} onChange={(event) => setProject(event.target.value)} />
    </div>
    {data.error ? <p className={styles.error}>{data.error}</p> : null}
    <div className={styles.grid}>{data.data.map((objective) => <Card key={objective.id}><CardHeader><CardTitle>{objective.sourceUrl ? <a href={objective.sourceUrl} target="_blank" rel="noreferrer">{objective.linearIdentifier}</a> : objective.linearIdentifier} · {objective.title}</CardTitle><CardDescription>{objective.status}{objective.project ? ` · ${objective.project}` : ''}</CardDescription></CardHeader><CardContent><div className={styles.row}><span>progress</span><strong>{objective.progress === null ? 'unavailable' : `${objective.progress}%`}</strong></div><div className={styles.row}><span>responsibility</span><strong>{objective.assignedAgent ?? objective.owner ?? 'unassigned'}</strong></div><div className={styles.row}><span>receipts</span><strong>{objective.receipts.length ? objective.receipts.map((receipt) => `${receipt.state}/${receipt.verificationState}`).join(', ') : 'unavailable'}</strong></div>{objective.blocker ? <p className={styles.blocker}>blocker: {objective.blocker}</p> : null}<small>source freshness: {objective.sourceUpdatedAt ?? 'unavailable'}</small></CardContent></Card>)}</div>
    {!loading && data.data.length === 0 ? <p className={styles.empty}>No observed objectives match these filters.</p> : null}
    {data.nextCursor ? <button className={styles.more} onClick={() => void load(data.nextCursor!)} disabled={loading}>{loading ? 'Loading…' : 'Load more'}</button> : null}
  </div>;
}
