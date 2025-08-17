import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";

import type { RootState } from "../../redux/store";
import type { PostCard } from "../../types/PostCard";
import type { User } from "../../types/User";

import {
  getPostCardById,
  getPostCardComments,
  createComment,
  likeComment,
  unlikeComment,
} from "../../shared/api/posts-api";
import { getUserById } from "../../shared/api/profile-api";

import EmojiPickerButton from "../../layouts/Emoji/Emoji";
import Gradient from "../../layouts/Gradient/Gradient";
import PostCardControls from "../PostCardControls/PostCardControls";



import styles from "./PostCardDetail.module.css";
import { isToday, isYesterday, differenceInDays } from "date-fns";
import { useFollow } from "../../shared/hooks/useFollow";
import { useLike } from "../../shared/hooks/useLike";

type CommentView = {
  _id: string;
  text: string;
  username: string;
  avatarUrl?: string;
  createdAt: string;
  likesCount: number;
  isLiked: boolean;
  pendingLike?: boolean;
};

const safeOrigin = (): string => {
  const be = import.meta.env.VITE_BACKEND_URL;
  if (be) return be;
  try {
    const api = import.meta.env.VITE_API_URL;
    if (api) return new URL(api).origin;
  } catch {}
  return "";
};

const resolveSrc = (url: string | undefined, base = ""): string => {
  if (!url) return "/n-icon.jpg";
  if (/^(?:https?:)?\/\//i.test(url) || url.startsWith("data:")) return url;
  return `${base}${url.startsWith("/") ? url : `/${url}`}`;
};

const PostCardDetail: React.FC = () => {
  const { postId } = useParams<{ postId: string }>();
  const navigate = useNavigate();

  const [post, setPostCard] = useState<PostCard | null>(null);
  const [author, setAuthor] = useState<User | null>(null);
  const [comments, setComments] = useState<CommentView[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [commentText, setCommentText] = useState("");
  const [sending, setSending] = useState(false);

  // меню действий (⋮)
  const [actionsOpen, setActionsOpen] = useState(false);

  const currentUser = useSelector((s: RootState) => s.auth.user) || null;
  const token = useSelector((s: RootState) => s.auth.token) || "";

  const { isFollowing, handleFollow, handleUnfollow } = useFollow(author, setAuthor);

  // ЛАЙК ПОСТА: обновляем локально и шлём событие в ленту/эксплорер
  const { isLiked, handleLike, handleUnlike } = useLike(post, (updated) => {
    setPostCard(updated);
    window.dispatchEvent(
      new CustomEvent("post:updated", { detail: { post: updated } })
    );
  });

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const beOrigin = useMemo(() => safeOrigin(), []);

  const handleEmojiInsert = useCallback((emoji: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart ?? commentText.length;
    const end = textarea.selectionEnd ?? commentText.length;
    const before = commentText.slice(0, start);
    const after = commentText.slice(end);
    const updated = before + emoji + after;
    setCommentText(updated);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.selectionStart = textarea.selectionEnd = start + emoji.length;
    });
  }, [commentText]);

  // авто-resize textarea
  useEffect(() => {
    const t = textareaRef.current;
    if (!t) return;
    t.style.height = "0px";
    const next = Math.min(t.scrollHeight, 120);
    t.style.height = next + "px";
  }, [commentText]);

  const getDateLabel = (createdAt?: string): string => {
    if (!createdAt) return "";
    const date = new Date(createdAt);
    if (isNaN(date.getTime())) return "";
    if (isToday(date)) return "Today";
    if (isYesterday(date)) return "Yesterday";
    const daysAgo = differenceInDays(new Date(), date);
    return `${daysAgo} ${daysAgo === 1 ? "Day" : "Days"}`;
  };

  const getAgoShort = (iso: string) => {
    const ms = Date.now() - new Date(iso).getTime();
    const m = Math.floor(ms / 60000);
    if (m < 1) return "just now";
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h`;
    const d = Math.floor(h / 24);
    return `${d}d`;
  };

  /** нормализация массива комментариев из API -> CommentView[] */
  const normalizeComments = useCallback((list: any[]): CommentView[] => {
    const me = currentUser?._id;
    return (Array.isArray(list) ? list : []).map((c: any) => {
      const likesArr: any[] = Array.isArray(c.likes) ? c.likes : [];
      const isLiked =
        !!me &&
        likesArr.some((id: any) => {
          if (typeof id === "string") return id === me;
          if (id?._id) return String(id._id) === me;
          return String(id) === me;
        });

      const avatarUrl = resolveSrc(
        (c.author?.avatarUrl && c.author.avatarUrl.trim() !== "" ? c.author.avatarUrl : "/n-icon.jpg"),
        beOrigin
      );

      return {
        _id: c._id,
        text: c.text,
        createdAt: c.createdAt || new Date().toISOString(),
        username:
          (c.author && (c.author.username || c.author.fullname)) ||
          "Unknown User",
        avatarUrl,
        likesCount: likesArr.length,
        isLiked,
        pendingLike: false,
      };
    });
  }, [currentUser?._id, beOrigin]);

  // Закрытие по Escape (не ломает клик по оверлею)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") navigate(-1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [navigate]);

  // Загрузка поста + автора
  useEffect(() => {
    document.body.style.overflow = "hidden";

    const fetchPostCard = async () => {
      try {
        if (!postId) return;
        const data = await getPostCardById(postId);
        setPostCard(data);

        const authorId = typeof data.author === "string" ? data.author : (data.author as any)._id;
        if (authorId) {
          const authorData = await getUserById(authorId);
          setAuthor(authorData);
        }
      } catch (err) {
        console.error(err);
        setError("Ошибка при загрузке поста");
      } finally {
        setLoading(false);
      }
    };

    fetchPostCard();
    return () => {
      document.body.style.overflow = "";
    };
  }, [postId]);

  // Загрузка комментариев
  useEffect(() => {
    const loadComments = async () => {
      if (!postId) return;
      try {
        setCommentsLoading(true);
        const list = await getPostCardComments(postId);
        setComments(normalizeComments(list));
      } catch (e) {
        console.error("load comments error:", e);
      } finally {
        setCommentsLoading(false);
      }
    };

    loadComments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postId]);

  const onClose = useCallback(() => navigate(-1), [navigate]);

  const refreshComments = useCallback(async () => {
    try {
      const list = await getPostCardComments(postId!);
      setComments(normalizeComments(list));
    } catch (e) {
      console.error("refresh comments error:", e);
    }
  }, [postId, normalizeComments]);

  const handleAddComment = useCallback(async () => {
    if (!commentText.trim() || sending) return;
    if (!token) return navigate("/login");

    try {
      setSending(true);
      const resp = await createComment(postId!, commentText.trim(), token);

      // 1) если пришёл updated post — сохраним его и сообщим ленте
      if (resp?.post) {
        setPostCard(resp.post);
        window.dispatchEvent(
          new CustomEvent("post:updated", { detail: { post: resp.post } })
        );
      }

      // 2) если пришёл созданный comment — добавим в список локально
      if (resp?.comment) {
        const c = resp.comment;

        const newItem: CommentView = {
          _id: c._id,
          text: c.text,
          username: c.author?.username || "You",
          avatarUrl: resolveSrc(
            c.author?.avatarUrl && c.author.avatarUrl.trim() !== "" ? c.author.avatarUrl : "/n-icon.jpg",
            beOrigin
          ),
          createdAt: c.createdAt || new Date().toISOString(),
          likesCount: Array.isArray(c.likes) ? c.likes.length : 0,
          isLiked: false,
        };
        setComments((prev) => [...prev, newItem]);

        // подстрахуемся: подтянем свежий пост и сообщим ленте
        try {
          const fresh = await getPostCardById(postId!);
          setPostCard(fresh);
          window.dispatchEvent(
            new CustomEvent("post:updated", { detail: { post: fresh } })
          );
        } catch {}
      } else {
        // 3) иначе гарантированно обновим список с сервера
        await refreshComments();
      }

      setCommentText("");
    } catch (e) {
      console.error("Failed to add comment:", e);
    } finally {
      setSending(false);
    }
  }, [commentText, sending, token, navigate, postId, beOrigin, refreshComments]);

  // Enter — отправка; Shift+Enter — перенос
  const onCommentKeyDown: React.KeyboardEventHandler<HTMLTextAreaElement> = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleAddComment();
    }
  };

  const onToggleCommentLike = useCallback(async (commentId: string, isLikedNow: boolean) => {
    if (!token) return navigate("/login");

    setComments((prev) =>
      prev.map((c) =>
        c._id === commentId
          ? {
              ...c,
              pendingLike: true,
              isLiked: !isLikedNow,
              likesCount: Math.max(0, Number(c.likesCount || 0) + (isLikedNow ? -1 : 1)),
            }
          : c
      )
    );

    try {
      const resp = isLikedNow
        ? await unlikeComment(postId!, commentId, token)
        : await likeComment(postId!, commentId, token);

      const raw = (resp && (resp.likesCount ?? resp.likes)) as unknown;
      const serverCount = Number(raw);

      setComments((prev) =>
        prev.map((c) => {
          if (c._id !== commentId) return c;
          return Number.isFinite(serverCount) && serverCount >= 0
            ? { ...c, likesCount: serverCount, pendingLike: false }
            : { ...c, pendingLike: false };
        })
      );
    } catch (e) {
      setComments((prev) =>
        prev.map((c) =>
          c._id === commentId
            ? {
                ...c,
                pendingLike: false,
                isLiked: isLikedNow,
                likesCount: Math.max(0, Number(c.likesCount || 0) + (isLikedNow ? 1 : -1)),
              }
            : c
        )
      );
      console.error("comment like toggle error", e);
    }
  }, [token, navigate, postId]);

  /* ======== Callbacks из PostCardControls для модалки ======== */
  const handleDeleted = useCallback((deletedId: string) => {
    const ev = new CustomEvent("post:deleted", { detail: { id: deletedId } });
    window.dispatchEvent(ev);
    navigate(-1);
  }, [navigate]);

  const handleEdited = useCallback((newCaption: string) => {
    setPostCard((p) => (p ? ({ ...p, caption: newCaption } as PostCard) : p));
    if (post) {
      const patched = { ...post, caption: newCaption } as PostCard;
      window.dispatchEvent(
        new CustomEvent("post:updated", { detail: { post: patched } })
      );
    }
  }, [post]);

  if (loading) {
    return (
      <div className={styles.overlay}>
        <div className={styles.modal}>Загрузка...</div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className={styles.overlay} onClick={onClose}>
        <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
          <p>{error || "Пост не найден"}</p>
          <button className={styles.closeBtn} onClick={onClose}>
            Закрыть
          </button>
        </div>
      </div>
    );
  }

  const isOwnPostCard =
    !!currentUser &&
    ((typeof post.author === "string" && post.author === currentUser._id) ||
      (typeof post.author !== "string" &&
        (post.author as any)?._id === currentUser._id));

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.photoSection}>
          <img
            src={resolveSrc(post.imageUrl, beOrigin)}
            alt="PostCard"
            className={styles.photo}
            loading="lazy"
            decoding="async"
          />
        </div>

        <div className={styles.infoSection}>
          <div className={styles.scrollableContent}>
            {author && (
              <div className={styles.authorInfo}>
                <Gradient
                  src={author.avatarUrl || "/n-icon.jpg"}
                  alt="avatar"
                  size={28}
                />
                <p>{author.username}</p>

                {currentUser && currentUser._id !== author._id && (
                  <>
                    <span>•</span>
                    <button
                      className={styles.followBtn}
                      onClick={isFollowing ? handleUnfollow : handleFollow}
                    >
                      {isFollowing ? "Отписаться" : "Подписаться"}
                    </button>
                  </>
                )}

                {/* Кнопка ⋮ — только для своего поста; ждём, пока автор подгрузится */}
                {isOwnPostCard && author?._id && (
                  <>
                    <button
                      className={styles.kebabButton}
                      type="button"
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
                        <circle cx="12" cy="5" r="2" />
                        <circle cx="12" cy="12" r="2" />
                        <circle cx="12" cy="19" r="2" />
                      </svg>
                    </button>

                    <PostCardControls
                      postId={post._id}
                      authorId={author._id}
                      isOpen={actionsOpen}
                      onClose={() => setActionsOpen(false)}
                      onDeleted={handleDeleted}
                      onEdited={handleEdited}
                    />
                  </>
                )}

                <button className={styles.closeBtn} onClick={onClose}>
                  <img src="/icon-close-lg.svg" alt="Close PostCard" />
                </button>
              </div>
            )}

            <div className={styles.postBlock}>
              {author && (
                <div className={styles.authorInfoShort}>
                  <Gradient
                    src={author.avatarUrl || "/n-icon.jpg"}
                    alt="avatar"
                    size={28}
                  />
                  <span className={styles.userPostCard}>
                    <p>
                      <b>{author.username}</b> {post.caption || "Без описания"}
                    </p>
                  </span>
                </div>
              )}
            </div>

            {commentsLoading ? (
              <p className={styles.empty}>Loading comments…</p>
            ) : comments.length === 0 ? (
              <p className={styles.empty}>No comments yet</p>
            ) : (
              <ul className={styles.commentsList}>
                {comments.map((c) => (
                  <li className={styles.commentItem} key={c._id}>
                    <Gradient
                      src={c.avatarUrl || "/n-icon.jpg"}
                      alt="avatar"
                      size={28}
                      noBorder
                    />
                    <div className={styles.commentBody}>
                      <p className={styles.commentText}>
                        <span className={styles.commentUser}>{c.username}</span>
                        {c.text}
                      </p>

                      <div className={styles.commentMetaRow}>
                        <div className={styles.commentMetaLeft}>
                          <span className={styles.commentTime}>
                            {getAgoShort(c.createdAt)}
                          </span>
                          <span className={styles.commentLikeCount}>
                            Likes: {Number(c.likesCount || 0)}
                          </span>
                        </div>

                        <button
                          type="button"
                          className={`${styles.commentLikeBtn} ${c.isLiked ? styles.liked : ""}`}
                          aria-label={c.isLiked ? "Unlike comment" : "Like comment"}
                          onClick={() => !c.pendingLike && onToggleCommentLike(c._id, c.isLiked)}
                          disabled={!!c.pendingLike}
                        />
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Нижняя панель c инпутом комментария */}
          <div className={styles.bottomBar}>
            <div className={styles.barLine}>
              <div className={styles.actions}>
                <img
                  src={isLiked ? "/icon-like-filled.svg" : "/icon-like.svg"}
                  alt="Like"
                  className={styles.icon}
                  onClick={isLiked ? handleUnlike : handleLike}
                />
                <img src="/icon-comments.svg" alt="Comment" className={styles.icon} />
              </div>

              <p className={styles.likes}>{post.likes?.length || 0} лайков</p>
              <p className={styles.time}>{getDateLabel(post.createdAt)}</p>
            </div>

            <div className={styles.commentForm}>
              <div className={styles.emojiBtn}>
                <EmojiPickerButton onSelect={handleEmojiInsert} />
              </div>

              <textarea
                ref={textareaRef}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={onCommentKeyDown}
                placeholder="Add a comment..."
                aria-label="Add a comment"
                rows={1}
              />

              <button
                type="button"
                onClick={handleAddComment}
                className={styles.sendBtn}
                disabled={sending || !commentText.trim()}
              >
                PostCard
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PostCardDetail;
