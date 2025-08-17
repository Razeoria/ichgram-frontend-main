import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import DropdownMenu from "../../layouts/DropdownMenu/DropdownMenu";
import styles from "./AlertsPanel.module.css";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  type NormalizedNotification,
} from "../../shared/api/notifications-api";

/** компактный “time ago” */
const timeAgo = (iso: string) => {
  const ms = Date.now() - new Date(iso).getTime();
  const m = Math.floor(ms / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} d`;
  const w = Math.floor(d / 7);
  return `${w} wk`;
};

type Props = { isOpen: boolean; onClose: () => void };

const BACKEND = import.meta.env.VITE_BACKEND_URL || "";
const toAbs = (raw?: string) => {
  if (!raw) return "";
  if (/^(?:https?:)?\/\//i.test(raw) || raw.startsWith("data:")) return raw;
  return `${BACKEND}${raw.startsWith("/") ? raw : `/${raw}`}`;
};

const AlertsPanel: React.FC<Props> = ({ isOpen, onClose }) => {
  const [items, setItems] = useState<NormalizedNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const navigate = useNavigate();
  const location = useLocation();

  // грузим при открытии
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    (async () => {
      try {
        const list = await getNotifications();
        if (!cancelled) setItems(Array.isArray(list) ? list : []);
      } catch (e: unknown) {
        if (!cancelled) {
          const msg = e instanceof Error ? e.message : "Failed to load notifications";
          setLoadError(msg);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const unread = useMemo(() => items.filter((n) => !n.isRead), [items]);
  const read = useMemo(() => items.filter((n) => n.isRead), [items]);

  const renderText = (n: NormalizedNotification) => {
    if (n.type === "like")
      return (
        <>
          <span className={styles.username}>{n.actor.username}</span>&nbsp;liked your photo.&nbsp;
          <span className={styles.time}>{timeAgo(n.createdAt)}</span>
        </>
      );
    if (n.type === "comment")
      return (
        <>
          <span className={styles.username}>{n.actor.username}</span>&nbsp;commented your photo.&nbsp;
          <span className={styles.time}>{timeAgo(n.createdAt)}</span>
        </>
      );
    if (n.type === "follow")
      return (
        <>
          <span className={styles.username}>{n.actor.username}</span>&nbsp;started following.&nbsp;
          <span className={styles.time}>{timeAgo(n.createdAt)}</span>
        </>
      );
    return (
      <>
        <span className={styles.username}>{n.actor.username}</span>&nbsp;
        {n.text || "activity"}.&nbsp;
        <span className={styles.time}>{timeAgo(n.createdAt)}</span>
      </>
    );
  };

  const navigateFromNotification = useCallback(
    (n: NormalizedNotification) => {
      if ((n.type === "like" || n.type === "comment") && n.postId) {
        navigate(`/posts/${n.postId}`, { state: { background: location } });
        return;
      }
      if (n.type === "follow" && n.actor?.username) {
        navigate(`/users/${n.actor.username}`);
      }
    },
    [navigate, location]
  );

  const onItemClick = async (n: NormalizedNotification) => {
    setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)));
    try {
      await markNotificationRead(n.id);
    } catch (err) {
      void err;
    }

    navigateFromNotification(n);
    onClose();
  };

  const onMarkAll = async () => {
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    try {
      await markAllNotificationsRead();
    } catch (err) {
      void err;
    }
  };

  return (
    <DropdownMenu isOpen={isOpen} onClose={onClose} title="Notifications">
      {loading && items.length === 0 ? (
        <p className={styles.subheading}>Loading…</p>
      ) : loadError ? (
        <p className={styles.subheading} style={{ color: "#b91c1c" }}>
          {loadError}
        </p>
      ) : items.length === 0 ? (
        <p className={styles.subheading}>No notifications yet</p>
      ) : (
        <>
          <div className={styles.headerRow}>
            <p className={styles.subheading} style={{ margin: 0, flex: 1 }}>
              New
            </p>
            {unread.length > 0 && (
              <button className={styles.markAllBtn} onClick={onMarkAll}>
                Mark all as read
              </button>
            )}
          </div>

          {/* НЕпрочитанные */}
          {unread.length > 0 ? (
            <ul className={styles.list} role="listbox" aria-label="Unread notifications">
              {unread.map((n) => (
                <li
                  key={n.id}
                  className={`${styles.notification} ${styles.unread}`}
                  onClick={() => onItemClick(n)}
                  tabIndex={0}
                  role="option"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onItemClick(n);
                    }
                  }}
                >
                  <img
                    className={styles.avatar}
                    src={toAbs(n.actor.avatarUrl) || "/n-icon.jpg"}
                    alt={n.actor.username}
                    loading="lazy"
                    decoding="async"
                  />
                  <div className={styles.text}>{renderText(n)}</div>
                  {(n.type === "like" || n.type === "comment") && n.postThumbUrl ? (
                    <img
                      className={styles.thumb}
                      src={toAbs(n.postThumbUrl)}
                      alt="post"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.emptyRow}>No new notifications</p>
          )}

          {/* Прочитанные */}
          {read.length > 0 && (
            <>
              <p className={styles.subheading} style={{ marginTop: 16 }}>
                Earlier
              </p>
              <ul className={styles.list} role="listbox" aria-label="Earlier notifications">
                {read.map((n) => (
                  <li
                    key={n.id}
                    className={styles.notification}
                    onClick={() => onItemClick(n)}
                    tabIndex={0}
                    role="option"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onItemClick(n);
                      }
                    }}
                  >
                    <img
                      className={styles.avatar}
                      src={toAbs(n.actor.avatarUrl) || "/n-icon.jpg"}
                      alt={n.actor.username}
                      loading="lazy"
                      decoding="async"
                    />
                    <div className={styles.text}>{renderText(n)}</div>
                    {(n.type === "like" || n.type === "comment") && n.postThumbUrl ? (
                      <img
                        className={styles.thumb}
                        src={toAbs(n.postThumbUrl)}
                        alt="post"
                        loading="lazy"
                        decoding="async"
                      />
                    ) : null}
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </DropdownMenu>
  );
};

export default AlertsPanel;

