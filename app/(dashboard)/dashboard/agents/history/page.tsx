'use client';

import { useEffect, useState } from 'react';
import styles from './page.module.css';

type Agent = { id: string; name: string; type: string; status: string; connectivity: string; classification: string; classificationEvidence: string | null; isSynthetic: boolean; lastHeartbeat: string | null; eventCount24h: number };

export default function AgentHistoryPage() {
  const [items, setItems] = useState<Agent[]>([]);
  const [includeSynthetic, setIncludeSynthetic] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams({ view: 'history' });
    if (includeSynthetic) params.set('includeSynthetic', 'true');
    fetch(`/api/agents?${params}`).then(async (response) => {
      if (!response.ok) throw new Error('historical agent data unavailable');
      setItems(await response.json());
    }).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'historical agent data unavailable'));
  }, [includeSynthetic]);

  return <div className={styles.container}>
    <header><h1>Agent History</h1><p>completed, retired, and unknown records remain visible without changing lifecycle classification.</p></header>
    <label className={styles.fixtureToggle}><input type="checkbox" checked={includeSynthetic} onChange={(event) => setIncludeSynthetic(event.target.checked)} /> include synthetic fixtures for review</label>
    {includeSynthetic && <p className={styles.fixtureNotice}>synthetic fixtures are visible for acceptance only. they are not production measurements.</p>}
    {error && <p className={styles.error}>{error}</p>}
    {!error && items.length === 0 && <p className={styles.empty}>No historical records are available.</p>}
    <div className={styles.grid}>{items.map((agent) => <article className={styles.card} key={agent.id}>
      <div className={styles.cardHeader}><h2>{agent.name}</h2><span>{agent.classification}</span></div>
      <p>{agent.type} · connectivity: {agent.connectivity} · office status: {agent.status}</p>
      <p>last heartbeat: {agent.lastHeartbeat ? new Date(agent.lastHeartbeat).toLocaleString() : 'unavailable'} · events/24h: {agent.eventCount24h}</p>
      <small>evidence: {agent.classificationEvidence ?? 'unavailable'}</small>
    </article>)}</div>
  </div>;
}
