import React, { useEffect, useMemo, useState, useCallback } from "react";
import { Link, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import type { RootState } from "../../redux/store";
import { useLike } from "../../shared/hooks/useLike";
import type { PostCard } from "../../types/PostCard";
import { getPostCardById } from "../../shared/api/posts-api";
import { followUser, unfollowUser } from "../../shared/api/users-api";

import PostCardControls from "../../components/PostCardControls/PostCardControls";

import styles from "./PostCardComponent.module.css";

/** Относительная дата (мин/часы/дни/недели, иначе формат dd Mon yyyy) */
const getDateLabel = (isoDate?: string) => {
  if (!isoDate) return "";
  const date = new Date(isoDate);
  const diffMs = Date.now() - date.getTime();
  const min = Math.floor(diffMs / 60000);
  const hr = Math.floor(min / 60);
  const day = Math.floor(hr / 24);
  const wk = Math.floor(day / 7);

  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  if (hr < 24) return `${hr} hour${hr > 1 ? "s" : ""} ago`;
  if (day < 7) return `${day} day${day > 1 ? "s" : ""} ago`;
  if (wk < 4) return `${wk} week${wk > 1 ? "s" : ""} ago`;

  return date.toLocaleDateString("en-US", { day: "2-digit", month: "short", year: "numeric" });
};

/** Безопасно собрать URL для картинок (поддержка абсолютных, data:, относительных) */
const getImageSrc = (url: string, base = "") => {
  if (!url) return "";
  if (/^(https?:)?\/\//i.test(url)) return url;       // http(s):// или //cdn
  if (/^data:image\//i.test(url)) return url;         // data:uri
  return `${base}${url}`;                              // относительный → через BACKEND_URL
};

interface PostCardProps {
  post: PostCard;
  onPostCardUpdate: (updatedPostCard: PostCard) => void;
}

const PostCardComponent: React.FC<PostCardProps> = ({ post, onPostCardUpdate }) => {
  const location = useLocation();
  const currentUser = useSelector((s: RootState) => s.auth.user);

  const [localPostCard, setLocalPostCard] = useState<PostCard>(post);
  const [showAllComments, setShowAllComments] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);

  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  const [actionsOpen, setActionsOpen] = useState(false);

  const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "";

  /* Автор поста (объект и id) */
  const authorObj = useMemo(
    () => (typeof localPostCard.author === "string" ? null : (localPostCard.author as any)),
    [localPostCard.author]
  );
  const authorId: string | null = useMemo(() => {
    return typeof localPostCard.author === "string"
      ? localPostCard.author
      : (localPostCard.author as any)?._id || null;
  }, [localPostCard.author]);
  const authorName =
    typeof localPostCard.author === "string" ? "Unknown" : (localPostCard.author as any)?.username;

  /* Синхронизация при смене входного пропса */
  useEffect(() => {
    setLocalPostCard(post);
    setShowAllComments(false);
  }, [post]);

  /* Следим за подпиской */
  useEffect(() => {
    if (!currentUser || !authorObj) {
      setIsFollowing(false);
      return;
    }
    const followers: any[] | undefined = Array.isArray(authorObj.followers)
      ? authorObj.followers
      : undefined;

    const followed = !!followers?.some((f: any) => (f?._id ?? f) === currentUser._id);
    setIsFollowing(followed);
  }, [authorObj, currentUser]);

  /* Лайки */
  const { isLiked, handleLike, handleUnlike, isProcessing } = useLike(
    localPostCard,
    (updatedPostCard) => {
      setLocalPostCard(updatedPostCard);
      onPostCardUpdate(updatedPostCard);
    }
  );

  const likesCount = useMemo(() => localPostCard.likes.length.toLocaleString(), [localPostCard.likes]);
  const dateLabel = useMemo(() => getDateLabel(localPostCard.createdAt), [localPostCard.createdAt]);

  /* Подгрузка полного поста (inline-комменты) */
  const loadComments = useCallback(async () => {
    if (commentsLoading) return;
    setCommentsLoading(true);
    try {
      const fullPostCard = await getPostCardById(localPostCard._id);
      setLocalPostCard(fullPostCard);
      setShowAllComments(true);
    } catch (error) {
      console.error("Ошибка при загрузке комментариев:", error);
    } finally {
      setCommentsLoading(false);
    }
  }, [commentsLoading, localPostCard._id]);

  /* Follow/Unfollow (с оптимистичным апдейтом) */
  const handleFollowToggle = useCallback(async () => {
    if (!currentUser || !authorId) return;

    setFollowLoading(true);
    try {
      if (isFollowing) {
        // оптимистично убрать себя из followers
        if (authorObj) {
          const next = Array.isArray(authorObj.followers) ? [...authorObj.followers] : [];
          (authorObj as any).followers = next.filter((f: any) => (f?._id ?? f) !== currentUser._id);
          setLocalPostCard((p) =>
            p && typeof p.author !== "string"
              ? ({ ...p, author: { ...(p.author as any), followers: (authorObj as any).followers } } as PostCard)
              : p
          );
        }
        await unfollowUser(authorId);
        setIsFollowing(false);
      } else {
        // оптимистично добавить себя в followers
        if (authorObj) {
          const next = Array.isArray(authorObj.followers) ? [...authorObj.followers] : [];
          next.push({ _id: currentUser._id });
          (authorObj as any).followers = next;
          setLocalPostCard((p) =>
            p && typeof p.author !== "string"
              ? ({ ...p, author: { ...(p.author as any), followers: next } } as PostCard)
              : p
          );
        }
        await followUser(authorId);
        setIsFollowing(true);
      }

      // подстраховка свежими данными
      try {
        const fresh = await getPostCardById(localPostCard._id);
        setLocalPostCard(fresh);
        onPostCardUpdate(fresh);
      } catch {}
    } catch (e) {
      console.error("Ошибка подписки:", e);
    } finally {
      setFollowLoading(false);
    }
  }, [authorObj, authorId, currentUser, isFollowing, localPostCard._id, onPostCardUpdate]);

  /* Колбэки для PostCardControls */
  const handleDeleted = useCallback((deletedId: string) => {
    window.dispatchEvent(new CustomEvent("post:deleted", { detail: { id: deletedId } }));
  }, []);

  const handleEdited = useCallback((newCaption: string) => {
    setLocalPostCard((p) => (p ? ({ ...p, caption: newCaption } as PostCard) : p));
  }, []);

  return (
    <div className={styles.post}>
      {/* HEADER */}
      <div className={styles.header}>
        {authorObj?.avatarUrl ? (
          <img
            src={getImageSrc(authorObj.avatarUrl, BACKEND_URL)}
            alt="Avatar"
            className={styles.avatar}
          />
        ) : (
          <div className={styles.avatar} aria-hidden="true" />
        )}

        <strong>{authorName}</strong>
        <span className={styles.date}>• {dateLabel} •</span>

        <div className={styles.spacer} />

        {currentUser && authorId && authorId !== currentUser._id && (
          <button
            className={styles.followBtn}
            onClick={handleFollowToggle}
            disabled={followLoading}
            aria-label={isFollowing ? "Unfollow user" : "Follow user"}
          >
            {followLoading ? "..." : isFollowing ? "Unfollow" : "Follow"}
          </button>
        )}

        {/* ⋮ показываем только на своём посте */}
        {currentUser && authorId === currentUser._id && (
          <>
            <button
              type="button"
              className={styles.kebabButton}
              aria-label="PostCard actions"
              title="More"
              onClick={() => setActionsOpen(true)}
            >
              <svg
                className={styles.kebabIcon}
                width="18"
                height="18"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle cx="12" cy="5" r="2"></circle>
                <circle cx="12" cy="12" r="2"></circle>
                <circle cx="12" cy="19" r="2"></circle>
              </svg>
            </button>

            <PostCardControls
              postId={localPostCard._id}
              authorId={authorId}
              isOpen={actionsOpen}
              onClose={() => setActionsOpen(false)}
              onDeleted={handleDeleted}
              onEdited={handleEdited}
            />
          </>
        )}
      </div>

      {/* MEDIA */}
      <div className={styles.imageWrapper}>
        <Link to={`/posts/${localPostCard._id}`} state={{ background: location }}>
          <img
            src={getImageSrc(localPostCard.imageUrl, BACKEND_URL)}
            alt="PostCard"
            style={{ cursor: "pointer" }}
            loading="lazy"
          />
        </Link>
      </div>

      {/* ACTIONS */}
      <div className={styles.actions}>
        <button
          onClick={isLiked ? handleUnlike : handleLike}
          disabled={isProcessing}
          aria-label={isLiked ? "Unlike post" : "Like post"}
          className={styles.iconButton}
          type="button"
        >
          <img
            src={isLiked ? "/icon-like-filled.svg" : "/icon-like.svg"}
            alt={isLiked ? "Liked" : "Not liked"}
            className={styles.icon}
          />
        </button>

        {/* Комментарии — открываем модалку поста */}
        <Link
          to={`/posts/${localPostCard._id}`}
          state={{ background: location }}
          aria-label="Open comments"
          title="Comments"
          style={{ display: "inline-flex" }}
        >
          <img src="/icon-comments.svg" className={styles.icon} alt="Comments" />
        </Link>
      </div>

      {/* META + фиксированная строка под "View all comments" */}
      <div className={styles.metaBlock}>
        <div className={styles.likes}>{likesCount} likes</div>

        {localPostCard.caption && (
          <div className={styles.caption}>
            <strong className={styles.captionAuthor}>{authorName}</strong>
            <span className={styles.captionText}>{localPostCard.caption}</span>
          </div>
        )}

        {!showAllComments && (
          <div className={styles.viewRow}>
            {localPostCard.comments && localPostCard.comments.length > 0 ? (
              <div
                className={styles.viewAll}
                onClick={loadComments}
                style={{
                  cursor: commentsLoading ? "wait" : "pointer",
                  userSelect: "none",
                  opacity: commentsLoading ? 0.6 : 1,
                }}
              >
                {`View all comments (${localPostCard.comments.length})`}
              </div>
            ) : (
              <span className={styles.viewAllPlaceholder} aria-hidden="true" />
            )}
          </div>
        )}
      </div>

      {/* COMMENTS LIST (после загрузки полного поста) */}
      {showAllComments && localPostCard.comments && (
        <>
          {localPostCard.comments.map((comment, idx) => (
            <div key={idx} className={styles.comment}>
              <strong>
                {typeof comment.author === "string"
                  ? "Unknown"
                  : (comment.author as any)?.username}
              </strong>{" "}
              {comment.text}
            </div>
          ))}
        </>
      )}
    </div>
  );
};

export default PostCardComponent;
