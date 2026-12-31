'use client';

import { useEffect, useState } from 'react';
import styles from './page.module.css';

type Agent = {
  id: string;
  name: string;
  type: string;
  project: string | null;
  status: string;
  lastHeartbeat: string | null;
};

export default function AgentsPage() {
  const [items, setItems] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/agents')
      .then(async (response) => {
        if (!response.ok) throw new Error('could not load agent status');
        return response.json() as Promise<Agent[]>;
      })
      .then((data) => {
        if (active) {
          setItems(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setError('could not load agent status');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className={styles.container}>
      <header>
        <h1>Agents</h1>
        <p>Read-only runtime status and connection health for the release candidate.</p>
      </header>

      <section className={styles.deferred} aria-labelledby="agent-administration-boundary">
        <h2 id="agent-administration-boundary">Protected administration</h2>
        <p>
          Enrollment decisions, credential provisioning, rotation, and revocation are not part of
          the ordinary Agents workspace in this release. They remain deferred behind a protected
          settings boundary; no credential or enrollment action is available here.
        </p>
      </section>

      {error && <p className={styles.error} role="alert">{error}</p>}
      <section className={styles.list} aria-labelledby="agent-status-heading">
        <h2 id="agent-status-heading">Agent status</h2>
        {loading && <p>Loading agent status…</p>}
        {!loading && items.length === 0 && !error && <p>no agent status available.</p>}
        {items.map((item) => (
          <article className={styles.card} key={item.id}>
            <div className={styles.row}>
              <div>
                <h3>{item.name}</h3>
                <p>{item.type} · {item.project ?? 'unscoped'}</p>
              </div>
              <span className={item.status === 'online' ? styles.online : styles.offline}>{item.status}</span>
            </div>
            <small>
              last heartbeat {item.lastHeartbeat ? new Date(item.lastHeartbeat).toLocaleString() : 'never'}
            </small>
          </article>
        ))}
      </section>
    </div>
  );
}
