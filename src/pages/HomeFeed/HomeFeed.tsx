import { useEffect, useState } from "react";
import styles from "./HomeFeed.module.css";

type PostCard = {
  _id: string;
  imageUrl: string;
  author?: { username?: string; avatarUrl?: string };
  createdAt?: string;
  likesCount?: number;
  commentsCount?: number;
  caption?: string;
};

export default function HomeFeed() {
  const [posts, setPostCards] = useState<PostCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch("/api/posts/feed", { credentials: "include" });
        if (!res.ok) throw new Error(`Feed error ${res.status}`);
        const data = await res.json();
        if (!Array.isArray(data)) throw new Error("Bad feed format");
        if (!cancelled) setPostCards(data);
      } catch (e: any) {
        if (!cancelled) setError(e?.message || "Load error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, []);

  if (loading) return <div style={{ padding: 16, opacity: 0.7 }}>Loading…</div>;
  if (error) return <div style={{ padding: 16, color: "#b91c1c" }}>Error: {error}</div>;
  if (posts.length === 0) return <div style={{ padding: 16, opacity: 0.7 }}>В вашей ленте пока пусто</div>;

  return (
    <div className={styles.feed}>
      {posts.map((p) => (
        <article key={p._id} className={styles.post}>
          {/* Header */}
          <div className={styles.header}>
            {p.author?.avatarUrl ? (
              <img src={p.author.avatarUrl} alt="avatar" className={styles.avatar} />
            ) : (
              <div className={styles.avatar} />
            )}
            <span className={styles.username}>@{p.author?.username ?? "user"}</span>
            <span className={styles.date}>
              {p.createdAt ? new Date(p.createdAt).toLocaleDateString() : ""}
            </span>
          </div>

          {/* Media */}
          <img src={p.imageUrl} alt="post" loading="lazy" className={styles.image} />

          {/* Footer */}
          <div className={styles.footer}>
            <div className={styles.stats}>
              ❤ {p.likesCount ?? 0} · 💬 {p.commentsCount ?? 0}
            </div>
            {p.caption && (
              <p className={styles.caption}>
                <b>@{p.author?.username ?? "user"}</b> {p.caption}
              </p>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}

