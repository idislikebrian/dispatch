"use client";

import { useEffect, useState } from "react";
import { fetchAPI } from "@/lib/api";
import styles from "./ContentList.module.css";
import { getPlatformIcon } from "@/lib/icons";
import { formatRelativeTime } from "@/lib/time";

interface ContentItem {
  id: string;
  title: string;
  project: string;
  platform: string;
  stage: string;
  ownerName: string;
  createdAt: string;
}

// API returns flat array of ContentItem[]

const STAGE_COLORS: Record<string, string> = {
  idea: "#6b7280",
  draft: "#d97706",
  editing: "#2563eb",
  scheduled: "#ea580c",
  published: "#16a34a",
  repurposed: "#7c3aed",
  archived: "#374151",
};

interface ContentListProps {
  filterStage?: string | null;
}

interface ContentResponse { items: ContentItem[]; total: number; }

export default function ContentList({ filterStage }: ContentListProps) {
  const [items, setItems] = useState<ContentItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const params = new URLSearchParams({ includeCounts: "true", limit: "1000" });
        if (filterStage) params.set("stage", filterStage);
        const data = await fetchAPI<ContentResponse>(`/api/content?${params}`);
        setItems(data.items || []);
        setTotal(data.total || 0);
        setError(null);
        setLoading(false);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to fetch content");
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [filterStage]);

  return (
    <div className={styles.container}>
      <div className={styles.header}><span>Content List</span><span className={styles.headerMeta}>{filterStage ? `filtered: ${filterStage}` : `all content · ${total} total`}</span></div>

      {error && <div className={styles.errorRow}>{error}</div>}

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.th}>Title</th>
              <th className={styles.th}>Platform</th>
              <th className={styles.th}>Stage</th>
              <th className={styles.th}>Owner</th>
              <th className={styles.th}>Project</th>
              <th className={styles.th}>Created</th>
            </tr>
          </thead>
          <tbody>
            {loading && !error && (
              <tr>
                <td colSpan={6} className={styles.empty}>
                  Loading…
                </td>
              </tr>
            )}
            {!loading && items.length === 0 && !error && (
              <tr>
                <td colSpan={6} className={styles.empty}>
                  No content items
                </td>
              </tr>
            )}
            {items.map((item) => (
              <tr key={item.id} className={styles.row}>
                <td className={styles.td}>
                  <span className={styles.titleCell} title={item.title}>
                    <span className={styles.icon}>{getPlatformIcon(item.platform, 14)}</span>
                    <span>{item.title}</span>
                  </span>
                </td>
                <td className={styles.td}>{item.platform}</td>
                <td className={styles.td}>
                  <span
                    className={styles.badge}
                    style={{
                      borderColor: STAGE_COLORS[item.stage] || "#999",
                      color: STAGE_COLORS[item.stage] || "#999",
                    }}
                  >
                    {item.stage}
                  </span>
                </td>
                <td className={styles.td}>{item.ownerName}</td>
                <td className={styles.td}>{item.project}</td>
                <td className={`${styles.td} ${styles.mono}`}>
                  {formatRelativeTime(item.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
