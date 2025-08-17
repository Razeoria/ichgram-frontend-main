import React, { useEffect, useRef, useState, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import type { RootState } from "../../redux/store";
import { deletePostCard, updatePostCardCaption } from "../../shared/api/posts-api";
import styles from "./PostCardControls.module.css";

type Props = {
  postId: string;
  authorId: string;
  isOpen: boolean;
  onClose: () => void;
  onDeleted?: (postId: string) => void;
  onEdited?: (newCaption: string) => void;
  initialCaption?: string;
};

const PostCardControls: React.FC<Props> = ({
  postId,
  authorId,
  isOpen,
  onClose,
  onDeleted,
  onEdited,
  initialCaption,
}) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  const firstFocusRef = useRef<HTMLButtonElement>(null);
  const lastFocusRef = useRef<HTMLButtonElement>(null);

  const navigate = useNavigate();
  const location = useLocation();

  const token = useSelector((s: RootState) => s.auth.token) || "";
  const me = useSelector((s: RootState) => s.auth.user);

  const [isEditing, setIsEditing] = useState(false);
  const [editedCaption, setEditedCaption] = useState(initialCaption || "");
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  const isOwner = !!me?._id && me._id === authorId;

  // закрыть по клику вне
  useEffect(() => {
    if (!isOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (!sheetRef.current) return;
      if (!sheetRef.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [isOpen, onClose]);

  // esc + lock scroll + фокус внутрь
  useEffect(() => {
    if (!isOpen) return;

    // lock body scroll
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      // focus trap
      if (e.key === "Tab" && sheetRef.current) {
        const focusables = sheetRef.current.querySelectorAll<HTMLElement>(
          'button, [href], textarea, input, select, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length) {
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey) {
            if (document.activeElement === first) {
              e.preventDefault();
              (last as HTMLElement).focus();
            }
          } else {
            if (document.activeElement === last) {
              e.preventDefault();
              (first as HTMLElement).focus();
            }
          }
        }
      }
    };

    document.addEventListener("keydown", onKey);

    // автофокус на первую кнопку
    const id = window.setTimeout(() => {
      (firstFocusRef.current || sheetRef.current)?.focus();
    }, 0);

    return () => {
      document.body.style.overflow = prev;
      clearTimeout(id);
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen, onClose]);

  // сброс состояний при каждом открытии
  useEffect(() => {
    if (isOpen) {
      setIsEditing(false);
      setIsConfirmingDelete(false);
      setEditedCaption(initialCaption || "");
    }
  }, [isOpen, initialCaption]);

  const handleGoToPostCard = () => {
    navigate(`/posts/${postId}`, { state: { background: location } });
    onClose();
  };

  const handleCopyLink = async () => {
    const url = `${window.location.origin}/posts/${postId}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    onClose();
  };

  const handleEditCaption = useCallback(async () => {
    if (!isOwner || !token) return;
    try {
      const updated = await updatePostCardCaption(postId, editedCaption, token);
      onEdited?.(updated.caption ?? editedCaption);
    } catch (e) {
      console.error("Edit post error", e);
    } finally {
      setIsEditing(false);
      onClose();
    }
  }, [isOwner, token, postId, editedCaption, onEdited, onClose]);

  const handleDeletePostCard = useCallback(async () => {
    if (!isOwner || !token) return;
    try {
      await deletePostCard(postId, token);
      onDeleted?.(postId);
    } catch (e) {
      console.error("Delete post error", e);
    } finally {
      setIsConfirmingDelete(false);
      onClose();
    }
  }, [isOwner, token, postId, onDeleted, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className={styles.backdrop}
      role="presentation"
      onClick={(e) => {
        // клики по фону уже ловятся в mousedown выше; оставим redundancy безопасно
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={styles.sheet}
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label="PostCard actions"
      >
        {isEditing ? (
          <>
            <textarea
              className={styles.captionInput}
              value={editedCaption}
              onChange={(e) => setEditedCaption(e.target.value)}
              placeholder="Write a caption…"
              rows={4}
              autoFocus
              aria-label="Edit caption"
            />
            <button
              className={styles.item}
              onClick={handleEditCaption}
              ref={firstFocusRef}
            >
              Save
            </button>
            <button className={styles.item} onClick={() => setIsEditing(false)} ref={lastFocusRef}>
              Cancel
            </button>
          </>
        ) : isConfirmingDelete ? (
          <>
            <div className={styles.confirmationText}>Delete this post?</div>
            <button
              className={`${styles.item} ${styles.danger}`}
              onClick={handleDeletePostCard}
              ref={firstFocusRef}
            >
              Yes, Delete
            </button>
            <button className={styles.item} onClick={() => setIsConfirmingDelete(false)} ref={lastFocusRef}>
              Cancel
            </button>
          </>
        ) : (
          <>
            {isOwner && (
              <button
                className={`${styles.item} ${styles.danger}`}
                onClick={() => setIsConfirmingDelete(true)}
                ref={firstFocusRef}
              >
                Delete
              </button>
            )}
            {isOwner && (
              <button className={styles.item} onClick={() => setIsEditing(true)}>
                Edit
              </button>
            )}
            <button className={styles.item} onClick={handleGoToPostCard}>
              Go to post
            </button>
            <button className={styles.item} onClick={handleCopyLink}>
              Copy link
            </button>
            <button className={styles.item} onClick={onClose} ref={lastFocusRef}>
              Cancel
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default PostCardControls;
