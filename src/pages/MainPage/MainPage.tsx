import { useEffect, useMemo, useState, useCallback } from "react";
import { useSelector } from "react-redux";
import type { RootState } from "../../redux/store";

import PostCardComponent from "../../layouts/PostCard/PostCardComponent";
import PostCardsFinished from "../../layouts/PostCardsFinished/PostCardsFinished";
import { getFeedPostCards } from "../../shared/api/posts-api";

import styles from "./MainPage.module.css";
import type { PostCard } from "../../types/PostCard";

/* ========================
  Вспомогательные утилиты
======================== */

/** Безопасно приводим вход к массиву постов */
const toPostCards = (input: unknown): PostCard[] =>
  Array.isArray(input) ? (input.filter(Boolean) as PostCard[]) : [];

/** Если у постов есть createdAt — сортируем по убыванию, иначе оставляем как есть */
const sortMaybeByCreatedDesc = (list: PostCard[]): PostCard[] => {
  if (!list.length || !(list[0] as any)?.createdAt) return list;
  return [...list].sort((a, b) => {
    const ad = (a as any).createdAt ? new Date((a as any).createdAt).getTime() : 0;
    const bd = (b as any).createdAt ? new Date((b as any).createdAt).getTime() : 0;
    return bd - ad;
  });
};

/** Вставка/обновление поста в массив (по _id) */
const upsertPostCard = (arr: PostCard[], next: PostCard, placeOnTop = false): PostCard[] => {
  const idx = arr.findIndex((p) => p._id === next._id);
  if (idx < 0) return placeOnTop ? [next, ...arr] : [...arr, next];
  const copy = arr.slice();
  copy[idx] = { ...arr[idx], ...next };
  return copy;
};

/** Типы payload'ов кастомных событий */
type CreatedUpdatedPayload = { post: PostCard };
type DeletedPayload = { id: string };

/* ========================
   Компонент
======================== */

const MainPage = () => {
  const token = useSelector((state: RootState) => state.auth.token);

  const [posts, setPostCards] = useState<PostCard[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /* Первичная загрузка ленты */
  useEffect(() => {
    let cancelled = false;

    if (!token) {
      setPostCards([]);
      setLoading(false);
      setError(null);
      return;
    }

    (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getFeedPostCards(token);
        if (cancelled) return;
        const normalized = sortMaybeByCreatedDesc(toPostCards(data));
        setPostCards(normalized);
      } catch (err: any) {
        if (cancelled) return;
        console.error("Ошибка загрузки постов:", err);
        setError(err?.message || "Ошибка загрузки постов");
        setPostCards([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token]);

  /* Единая точка локального обновления карточки */
  const handlePostCardUpdate = useCallback((updated: PostCard) => {
    setPostCards((prev) => upsertPostCard(prev, updated));
  }, []);

  /* Мост между модалками / созданием / лайками и лентой */
  useEffect(() => {
    const onCreated = (e: Event) => {
      const detail = (e as CustomEvent<CreatedUpdatedPayload>).detail;
      if (!detail?.post) return;
      setPostCards((prev) => sortMaybeByCreatedDesc(upsertPostCard(prev, detail.post, true)));
    };

    const onUpdated = (e: Event) => {
      const detail = (e as CustomEvent<CreatedUpdatedPayload>).detail;
      if (!detail?.post) return;
      setPostCards((prev) => upsertPostCard(prev, detail.post));
    };

    const onDeleted = (e: Event) => {
      const detail = (e as CustomEvent<DeletedPayload>).detail;
      if (!detail?.id) return;
      setPostCards((prev) => prev.filter((p) => p._id !== detail.id));
    };

    window.addEventListener("post:created", onCreated as EventListener);
    window.addEventListener("post:updated", onUpdated as EventListener);
    window.addEventListener("post:deleted", onDeleted as EventListener);

    return () => {
      window.removeEventListener("post:created", onCreated as EventListener);
      window.removeEventListener("post:updated", onUpdated as EventListener);
      window.removeEventListener("post:deleted", onDeleted as EventListener);
    };
  }, []);

  /* Мемоизированный список карточек фида */
  const feed = useMemo(
    () =>
      posts.map((post) => (
        <div key={post._id} className={styles.card}>
          <PostCardComponent post={post} onPostCardUpdate={handlePostCardUpdate} />
        </div>
      )),
    [posts, handlePostCardUpdate]
  );

  /* Рендер */
  return (
    <>
      {/* Статусы */}
      {loading && posts.length === 0 && (
        <div className={styles.state}>Загрузка…</div>
      )}
      {error && posts.length === 0 && (
        <div className={styles.state}>Ошибка: {error}</div>
      )}

      {/* Лента */}
      {posts.length > 0 && <div className={styles.masonry}>{feed}</div>}

      {/* Хвост ленты */}
      {!loading && posts.length > 0 && <PostCardsFinished />}

      {/* Пусто */}
      {!loading && !error && token && posts.length === 0 && (
        <div className={styles.state}>В вашей ленте пока пусто</div>
      )}
    </>
  );
};

export default MainPage;
