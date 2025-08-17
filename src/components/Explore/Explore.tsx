import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { getExplorePostCards } from "../../shared/api/posts-api";
import styles from "./Explore.module.css";

type ExplorePost = {
  _id: string;
  imageUrl: string;
};

// безопаснее считываем ORIGIN из .env
const API_ORIGIN = (() => {
  const be = import.meta.env.VITE_BACKEND_URL as string | undefined;
  if (be) return be;
  try {
    const api = import.meta.env.VITE_API_URL as string | undefined;
    if (api) return new URL(api).origin;
  } catch (err) {
    void err;
  }
  return "";
})();

const withOrigin = (url: string) =>
  typeof url === "string" && url.startsWith("/") ? `${API_ORIGIN}${url}` : url;

function isExplorePost(v: unknown): v is ExplorePost {
  return (
    !!v &&
    typeof (v as Record<string, unknown>)._id === "string" &&
    typeof (v as Record<string, unknown>).imageUrl === "string"
  );
}

function normalizeIncoming(v: unknown): ExplorePost | null {
  if (!v || typeof v !== "object") return null;
  const obj = v as Record<string, unknown>;
  const rawId = obj._id;
  const rawUrl = obj.imageUrl;
  const _id =
    typeof rawId === "string" ? rawId : rawId != null ? String(rawId) : "";
  const imageUrl = typeof rawUrl === "string" ? rawUrl : "";
  if (!_id || !imageUrl) return null;
  return { _id, imageUrl: withOrigin(imageUrl) };
}

const Explore = () => {
  const [posts, setPosts] = useState<ExplorePost[]>([]);
  const [loadedIds, setLoadedIds] = useState<Set<string>>(new Set());

  const navigate = useNavigate();
  const location = useLocation();

  const openPostModal = (postId: string) => {
    navigate(`/posts/${postId}`, { state: { background: location } });
  };

  const upsertPost = (incoming: unknown) => {
    if (isExplorePost(incoming)) {
      const normalized = { ...incoming, imageUrl: withOrigin(incoming.imageUrl) };
      setPosts((prev) => {
        const idx = prev.findIndex((p) => p._id === normalized._id);
        if (idx === -1) return [normalized, ...prev];
        const next = [...prev];
        next[idx] = { ...next[idx], ...normalized };
        return next;
      });
      return;
    }
    const normalized = normalizeIncoming(incoming);
    if (!normalized) return;
    setPosts((prev) => {
      const idx = prev.findIndex((p) => p._id === normalized._id);
      if (idx === -1) return [normalized, ...prev];
      const next = [...prev];
      next[idx] = { ...next[idx], ...normalized };
      return next;
    });
  };

  const removePost = (id?: string) => {
    if (!id) return;
    setPosts((prev) => prev.filter((p) => p._id !== id));
    setLoadedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  // начальная загрузка
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await getExplorePostCards();
        if (!cancelled) {
          const list = Array.isArray(data) ? data : [];
          setPosts(
            list
              .map((p: unknown) => normalizeIncoming(p))
              .filter((x): x is ExplorePost => Boolean(x))
          );
        }
      } catch (error) {
        // показываем 1 раз, без пустого catch
        // можно заменить на toast, если есть
        // eslint-disable-next-line no-console
        console.error("Ошибка загрузки Explore:", error);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // «живые» обновления от модалки/ленты
  useEffect(() => {
    const onCreated = (e: Event) => upsertPost((e as CustomEvent).detail?.post);
    const onUpdated = (e: Event) => upsertPost((e as CustomEvent).detail?.post);
    const onDeleted = (e: Event) => removePost((e as CustomEvent).detail?.id);

    window.addEventListener("post:created", onCreated);
    window.addEventListener("post:updated", onUpdated);
    window.addEventListener("post:deleted", onDeleted);
    return () => {
      window.removeEventListener("post:created", onCreated);
      window.removeEventListener("post:updated", onUpdated);
      window.removeEventListener("post:deleted", onDeleted);
    };
  }, []);

  const getItemClass = (index: number) =>
    index % 7 === 2 || index % 7 === 5 ? styles.itemWide : styles.itemSquare;

  return (
    <div className={styles.grid}>
      {posts.map((post, index) => {
        const loaded = loadedIds.has(post._id);
        return (
          <button
            key={post._id}
            className={`${styles.item} ${getItemClass(index)}${
              loaded ? " " + styles.loaded : ""
            }`}
            onClick={() => openPostModal(post._id)}
            aria-label="Open post"
            title="Open post"
            type="button"
          >
            <img
              className={styles.postImage}
              src={post.imageUrl}
              alt="explore post"
              loading="lazy"
              decoding="async"
              draggable={false}
              onLoad={() =>
                setLoadedIds((prev) => {
                  if (prev.has(post._id)) return prev;
                  const next = new Set(prev);
                  next.add(post._id);
                  return next;
                })
              }
            />
          </button>
        );
      })}
    </div>
  );
};

export default Explore;
