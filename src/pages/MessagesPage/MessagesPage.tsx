// src/pages/MessagesPage/MessagesPage.tsx
import { useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { selectAuthUser, selectToken } from "../../redux/auth/auth-selectors";
import { getSocket } from "../../shared/socket";
import { searchUsers, getUserById, type FoundUser } from "../../shared/api/users-api";
import styles from "./MessagesPage.module.css";

type Msg = {
  _id: string;
  conversationId: string;
  sender: string;
  recipient: string;
  text?: string;
  imageUrl?: string;
  createdAt: string;
  __optimistic?: boolean;
};

type Preview = {
  peerId: string;
  username?: string;
  name?: string;
  avatar?: string;
  lastText?: string;
  lastAt?: string;
  unread?: number;
};

const BACKEND = (import.meta.env.VITE_BACKEND_URL as string) || "http://localhost:3000";
const FALLBACK_AVATAR = "/n-icon.jpg";

const toAbs = (url?: string): string => {
  if (!url) return FALLBACK_AVATAR;
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith("/")) return `${BACKEND}${url}`;
  return `${BACKEND}/uploads/${url}`;
};

// localStorage ключи (совместимость со старыми)
const keySorted = (a: string, b: string) => `chat:conv:${[a, b].sort().join("_")}`;
const keyLegacyAB = (a: string, b: string) => `chat:conv:${a}_${b}`;
const keyLegacyBA = (a: string, b: string) => `chat:conv:${b}_${a}`;
const inboxKey = (selfId: string) => `chat:inbox:${selfId}`;
const activeKey = (selfId: string) => `chat:active:${selfId}`;

function findConvKey(selfId?: string, peerId?: string): string | null {
  if (!selfId || !peerId) return null;
  const candidates = [keySorted(selfId, peerId), keyLegacyAB(selfId, peerId), keyLegacyBA(selfId, peerId)];
  for (const k of candidates) {
    if (localStorage.getItem(k)) return k;
  }
  return candidates[0];
}

function loadConv(selfId?: string, peerId?: string): Msg[] {
  if (!selfId || !peerId) return [];
  try {
    const k = findConvKey(selfId, peerId);
    const raw = k ? localStorage.getItem(k) : null;
    return raw ? (JSON.parse(raw) as Msg[]) : [];
  } catch {
    return [];
  }
}
function saveConv(selfId?: string, peerId?: string, list?: Msg[]) {
  if (!selfId || !peerId || !list) return;
  try {
    const json = JSON.stringify(list);
    localStorage.setItem(keySorted(selfId, peerId), json);
    localStorage.setItem(keyLegacyAB(selfId, peerId), json);
    localStorage.setItem(keyLegacyBA(selfId, peerId), json);
  } catch {}
}
function loadInbox(selfId?: string): Record<string, Preview> {
  if (!selfId) return {};
  try {
    const raw = localStorage.getItem(inboxKey(selfId));
    return raw ? (JSON.parse(raw) as Record<string, Preview>) : {};
  } catch {
    return {};
  }
}
function saveInbox(selfId?: string, data?: Record<string, Preview>) {
  if (!selfId || !data) return;
  try {
    localStorage.setItem(inboxKey(selfId), JSON.stringify(data));
  } catch {}
}
function loadActive(selfId?: string): string | null {
  if (!selfId) return null;
  try {
    return localStorage.getItem(activeKey(selfId));
  } catch {
    return null;
  }
}
function saveActive(selfId?: string, peerId?: string) {
  if (!selfId) return;
  try {
    if (peerId) localStorage.setItem(activeKey(selfId), peerId);
    else localStorage.removeItem(activeKey(selfId));
  } catch {}
}

const sortByDateAsc = (a: Msg, b: Msg) =>
  new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();

const mergeHistory = (server: Msg[], local: Msg[]) => {
  const seen = new Set<string>();
  const all = [...server, ...local];
  const uniq: Msg[] = [];
  for (const m of all) {
    const key = m._id;
    if (!seen.has(key)) {
      seen.add(key);
      uniq.push(m);
    }
  }
  return uniq.sort(sortByDateAsc);
};

function formatDateLine(ts?: string) {
  if (!ts) return "";
  const d = new Date(ts);
  return d.toLocaleString([], {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// throttle с корректной типизацией аргументов
function throttle<Args extends unknown[]>(
  fn: (...args: Args) => void,
  ms: number
): (...args: Args) => void {
  let last = 0;
  let t: ReturnType<typeof setTimeout> | null = null;

  return (...args: Args) => {
    const now = Date.now();
    const invoke = () => {
      last = Date.now();
      fn(...args);
    };
    if (now - last >= ms) {
      invoke();
    } else {
      if (t) clearTimeout(t);
      t = setTimeout(invoke, ms - (now - last));
    }
  };
}

const MessagesPage = () => {
  const me = useSelector(selectAuthUser);
  const token = useSelector(selectToken);

  const [peer, setPeer] = useState<FoundUser | null>(null);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<FoundUser[]>([]);
  const [items, setItems] = useState<Msg[]>([]);
  const [typingFrom, setTypingFrom] = useState<string | null>(null);
  const [previews, setPreviews] = useState<Record<string, Preview>>({});
  const [userCache, setUserCache] = useState<Record<string, FoundUser>>({});
  const [text, setText] = useState("");

  const socket = useMemo(() => (token ? getSocket(token) : null), [token]);

  const listRef = useRef<HTMLDivElement | null>(null);
  const peerIdRef = useRef<string | null>(null);
  const meIdRef = useRef<string | null>(null);
  const userCacheRef = useRef(userCache);

  useEffect(() => {
    meIdRef.current = me?._id ?? null;
  }, [me?._id]);
  useEffect(() => {
    userCacheRef.current = userCache;
  }, [userCache]);
  useEffect(() => {
    peerIdRef.current = peer?._id || null;
  }, [peer?._id]);

  // начальные данные слева
  useEffect(() => {
    if (!me?._id) return;
    setPreviews(loadInbox(me._id));
    const active = loadActive(me._id);
    if (active) {
      peerIdRef.current = active;
      setPeer({ _id: active, username: active } as FoundUser);
    }
  }, [me?._id]);

  // лукап полной инфы по текущему peer
  useEffect(() => {
    const run = async () => {
      if (!peer?._id) return;
      const lacksName = !peer.username && (peer as any).name == null;
      const lacksAvatar =
        (peer as any).avatarURL == null &&
        (peer as any).avatarUrl == null &&
        (peer as any).avatar == null;
      if (!lacksName && !lacksAvatar) return;
      try {
        const full = await getUserById(peer._id);
        setUserCache((c) => ({ ...c, [peer._id]: full }));
        setPeer(full);
        setPreviews((prev) => {
          const p = prev[peer._id] || { peerId: peer._id };
          const updated: Record<string, Preview> = {
            ...prev,
            [peer._id]: {
              ...p,
              peerId: peer._id,
              username: full.username ?? p.username,
              name: (full as any).name ?? p.name,
              avatar: toAbs((full as any).avatarURL || (full as any).avatarUrl || (full as any).avatar),
            },
          };
          saveInbox(me?._id, updated);
          return updated;
        });
      } catch {}
    };
    run();
  }, [peer?._id, me?._id]);

  // поиск пользователей
  useEffect(() => {
    if (!query.trim()) {
      setFound([]);
      return;
    }
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        const res = await searchUsers(query.trim());
        if (!cancelled) setFound(res);
      } catch {
        if (!cancelled) setFound([]);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query]);

  // автоскролл
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [items]);

  // стабильные socket listeners
  useEffect(() => {
    if (!socket) return;

    const onNew = (msg: Msg) => {
      const myId = meIdRef.current;
      if (!myId) return;

      const otherId = msg.sender === myId ? msg.recipient : msg.sender;
      const currentPeerId = peerIdRef.current;

      if (currentPeerId && otherId === currentPeerId) {
        setItems((prev) => {
          const idxTemp = prev.findIndex(
            (m) =>
              m.__optimistic &&
              m.sender === msg.sender &&
              m.recipient === msg.recipient &&
              m.text === msg.text
          );
          if (idxTemp >= 0) {
            const copy = prev.slice();
            copy[idxTemp] = { ...msg, __optimistic: false };
            saveConv(myId, currentPeerId, copy);
            return copy;
          }
          if (prev.some((m) => m._id === msg._id)) return prev;
          const next = [...prev, { ...msg, __optimistic: false }];
          saveConv(myId, currentPeerId, next);
          return next;
        });
      } else {
        const prevList = loadConv(myId, otherId);
        if (!prevList.some((m) => m._id === msg._id)) {
          const nextList = [...prevList, { ...msg, __optimistic: false }];
          saveConv(myId, otherId, nextList);
        }
      }

      setPreviews((prev) => {
        const prevItem = prev[otherId] || {};
        const currentPeerId2 = peerIdRef.current;
        const nextUnread =
          msg.sender === otherId && (!currentPeerId2 || currentPeerId2 !== otherId)
            ? (prevItem.unread || 0) + 1
            : prevItem.unread || 0;
        const updated: Record<string, Preview> = {
          ...prev,
          [otherId]: {
            peerId: otherId,
            username: prevItem.username,
            name: prevItem.name,
            avatar: prevItem.avatar,
            lastText: msg.text || prevItem.lastText,
            lastAt: msg.createdAt || prevItem.lastAt,
            unread: nextUnread,
          },
        };
        saveInbox(myId, updated);
        return updated;
      });

      if (!userCacheRef.current[otherId]) {
        getUserById(otherId)
          .then((u) => {
            setUserCache((c) => ({ ...c, [otherId]: u }));
            setPreviews((prev) => {
              const p = prev[otherId] || { peerId: otherId };
              const updated: Record<string, Preview> = {
                ...prev,
                [otherId]: {
                  ...p,
                  username: u.username ?? p.username,
                  name: (u as any).name ?? p.name,
                  avatar: toAbs((u as any).avatarURL || (u as any).avatarUrl || (u as any).avatar),
                },
              };
              const myId2 = meIdRef.current;
              if (myId2) saveInbox(myId2, updated);
              return updated;
            });
          })
          .catch(() => {});
      }
    };

    const onTyping = ({ from }: { from: string }) => {
      const currentPeerId = peerIdRef.current;
      if (currentPeerId && from === currentPeerId) {
        setTypingFrom(from);
        setTimeout(() => setTypingFrom(null), 1200);
      }
    };

    const onHistory = (payload: { peerId?: string; messages?: Msg[] } | Msg[]) => {
      const myId = meIdRef.current;
      const currentPeerId = peerIdRef.current;
      if (!myId || !currentPeerId) return;
      const msgs = Array.isArray(payload) ? payload : payload?.messages || [];
      const cached = loadConv(myId, currentPeerId);
      const merged = mergeHistory(msgs, cached).map((m) => ({ ...m, __optimistic: false }));
      setItems(merged);
      saveConv(myId, currentPeerId, merged);
      const last = merged[merged.length - 1];
      if (last) {
        setPreviews((prev) => {
          const p = prev[currentPeerId] || { peerId: currentPeerId };
          const updated: Record<string, Preview> = {
            ...prev,
            [currentPeerId]: {
              ...p,
              lastText: last.text || p.lastText,
              lastAt: last.createdAt || p.lastAt,
              unread: 0,
            },
          };
          saveInbox(myId, updated);
          return updated;
        });
      }
    };

    socket.on("chat:new", onNew);
    socket.on("chat:typing", onTyping);
    socket.on("chat:history", onHistory);

    return () => {
      socket.off("chat:new", onNew);
      socket.off("chat:typing", onTyping);
      socket.off("chat:history", onHistory);
    };
  }, [socket]);

  // re-join при (ре)коннекте
  useEffect(() => {
    if (!socket) return;
    const rejoin = () => {
      const currentPeerId = peerIdRef.current;
      const myId = meIdRef.current;
      if (!currentPeerId || !myId) return;
      socket.emit("chat:join", currentPeerId, (ack?: { messages?: Msg[] } | Msg[]) => {
        const msgs = Array.isArray(ack) ? ack : ack?.messages || [];
        const cached = loadConv(myId, currentPeerId);
        const merged = mergeHistory(msgs, cached).map((m) => ({ ...m, __optimistic: false }));
        setItems(merged);
        saveConv(myId, currentPeerId, merged);
      });
    };
    socket.on("connect", rejoin);
    socket.on("reconnect", rejoin);
    return () => {
      socket.off("connect", rejoin);
      socket.off("reconnect", rejoin);
    };
  }, [socket]);

  // выбор собеседника — join и сброс непрочитанного
  useEffect(() => {
    if (!socket || !peer?._id || !me?._id) return;
    saveActive(me._id, peer._id);
    const cached = loadConv(me._id, peer._id);
    setItems(cached);

    socket.emit("chat:join", peer._id, (ack: { messages?: Msg[] } | Msg[] | undefined) => {
      const msgs = Array.isArray(ack) ? ack : ack?.messages || [];
      if (msgs && msgs.length) {
        const merged = mergeHistory(msgs, cached).map((m) => ({ ...m, __optimistic: false }));
        setItems(merged);
        saveConv(me._id, peer._id, merged);
        const last = merged[merged.length - 1];
        if (last) {
          setPreviews((prev) => {
            const p = prev[peer._id] || { peerId: peer._id };
            const updated: Record<string, Preview> = {
              ...prev,
              [peer._id]: {
                ...p,
                lastText: last.text || p.lastText,
                lastAt: last.createdAt || p.lastAt,
                unread: 0,
              },
            };
            saveInbox(me._id, updated);
            return updated;
          });
        }
      }
    });

    setPreviews((prev) => {
      if (!prev[peer._id]) return prev;
      const updated = { ...prev, [peer._id]: { ...prev[peer._id], unread: 0 } };
      saveInbox(me._id, updated);
      return updated;
    });
  }, [socket, peer?._id, me?._id]);

  // дозаполнение превью
  useEffect(() => {
    if (!me?._id) return;
    const ids = Object.keys(previews);
    if (!ids.length) return;
    ids.forEach(async (id) => {
      const p = previews[id];
      const needName = !p?.username;
      const needAvatar = !p?.avatar;
      if (!needName && !needAvatar) return;
      try {
        const u = userCache[id] || (await getUserById(id));
        if (!userCache[id]) setUserCache((c) => ({ ...c, [id]: u }));
        setPreviews((prev) => {
          const cur = prev[id] || { peerId: id };
          const upd: Record<string, Preview> = {
            ...prev,
            [id]: {
              ...cur,
              username: u.username ?? cur.username,
              name: (u as any).name ?? cur.name,
              avatar: toAbs((u as any).avatarURL || (u as any).avatarUrl || (u as any).avatar) || cur.avatar,
            },
          };
          saveInbox(me._id, upd);
          return upd;
        });
      } catch {}
    });
  }, [previews, me?._id, userCache]);

  // отправка с оптимизмом
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const s = socket;
    const pid = peer?._id;
    const myId = me?._id;
    const content = text.trim();
    if (!s || !pid || !myId || !content) return;

    const tempId = `tmp_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const optimistic: Msg = {
      _id: tempId,
      conversationId: keySorted(myId, pid),
      sender: myId,
      recipient: pid,
      text: content,
      createdAt: new Date().toISOString(),
      __optimistic: true,
    };

    setItems((prev) => {
      const next = [...prev, optimistic];
      saveConv(myId, pid, next);
      return next;
    });
    setPreviews((prev) => {
      const p = prev[pid] || { peerId: pid };
      const updated: Record<string, Preview> = {
        ...prev,
        [pid]: { ...p, lastText: content, lastAt: optimistic.createdAt, peerId: pid, unread: 0 },
      };
      saveInbox(myId, updated);
      return updated;
    });

    s.emit("chat:send", { recipientId: pid, text: content });
    setText("");
  };

  const emitTypingThrottled = useMemo(
    () =>
      throttle((id: string) => {
        if (socket) socket.emit("chat:typing", id);
      }, 600),
    [socket]
  );

  const onChangeText = (v: string) => {
    setText(v);
    const id = peerIdRef.current;
    if (id) emitTypingThrottled(id);
  };

  const leftList: Preview[] = query.trim()
    ? found.map((u) => ({
        peerId: u._id,
        username: u.username,
        name: (u as any).name,
        avatar: toAbs((u as any).avatarURL || (u as any).avatarUrl || (u as any).avatar),
      }))
    : Object.values(previews).sort((a, b) => +new Date(b.lastAt || 0) - +new Date(a.lastAt || 0));

  const cachedPeer = peer?._id ? userCache[peer._id] : undefined;
  const currentAvatar = toAbs(
    (peer as any)?.avatarURL ||
      (peer as any)?.avatarUrl ||
      (peer as any)?.avatar ||
      (cachedPeer as any)?.avatarURL ||
      (cachedPeer as any)?.avatarUrl ||
      (cachedPeer as any)?.avatar
  );
  const currentName =
    peer?.username || (cachedPeer?.username as string) || peer?._id?.slice(0, 10) || "—";

  const selectPeer = async (peerId: string) => {
    peerIdRef.current = peerId;
    if (!userCache[peerId]) {
      try {
        const u = await getUserById(peerId);
        setUserCache((c) => ({ ...c, [peerId]: u }));
        setPeer(u);
      } catch {
        setPeer({ _id: peerId, username: peerId } as FoundUser);
      }
    } else {
      setPeer(userCache[peerId]);
    }
    saveActive(me?._id, peerId);
  };

  return (
    <div className={styles.wrap}>
      <aside className={styles.left}>
        <div className={styles.leftHeader}>
          <div className={styles.brand}>itcareerhub</div>
          <input
            className={styles.peerInput}
            placeholder="Search users..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className={styles.dialogList}>
          {!leftList.length && !query && (
            <div style={{ padding: 12, color: "#9ca3af" }}>No dialogs yet</div>
          )}
          {leftList.map((p) => {
            const active = p.peerId === peer?._id;
            const avatar =
              p.avatar ||
              toAbs(
                (userCache[p.peerId] as any)?.avatarURL ||
                  (userCache[p.peerId] as any)?.avatarUrl ||
                  (userCache[p.peerId] as any)?.avatar
              );
            const title =
              p.username ||
              (userCache[p.peerId]?.username as string) ||
              p.peerId.slice(0, 10);
            return (
              <button
                key={p.peerId}
                className={`${styles.dialogItem} ${active ? styles.dialogActive : ""}`}
                onClick={() => selectPeer(p.peerId)}
                title={title}
              >
                <img className={styles.avatar} src={avatar || FALLBACK_AVATAR} alt="" />
                <div className={styles.dialogMeta}>
                  <div className={styles.dialogTopRow}>
                    <span className={styles.username}>{title}</span>
                    <span className={styles.timeHint}>
                      {p.lastAt
                        ? new Date(p.lastAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                        : ""}
                    </span>
                  </div>
                  <div className={styles.previewText}>
                    {p.lastText || ""}
                    {p.unread ? ` • ${p.unread} new` : ""}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      <section className={styles.right}>
        <div className={styles.chatHeaderCenter}>
          <img className={styles.headerAvatarLg} src={peer ? currentAvatar : FALLBACK_AVATAR} alt="" />
          <div className={styles.headerNameCenter}>{peer ? currentName : "Select a dialog"}</div>
          <div className={styles.headerSubCenter}>
            {peer ? `${currentName} • ICHgram` : "Pick a user from the list"}
          </div>
          {peer ? (
            <Link to={`/users/${peer.username || peer._id}`} className={styles.viewProfileBtnSecondary}>
              View profile
            </Link>
          ) : (
            <button className={styles.viewProfileBtnSecondary} disabled>
              View profile
            </button>
          )}
        </div>

        {items.length ? (
          <div className={styles.dateLine}>{formatDateLine(items[items.length - 1].createdAt)}</div>
        ) : null}

        <div ref={listRef} className={styles.chatList}>
          {items.map((m) => {
            const mine = m.sender === me?._id;
            return (
              <div key={m._id} className={`${styles.msgRow} ${mine ? styles.rightAlign : styles.leftAlign}`}>
                {!mine && <img className={styles.rowAvatar} src={peer ? currentAvatar : FALLBACK_AVATAR} alt="" />}
                <div
                  className={`${styles.bubble} ${mine ? styles.me : styles.other}`}
                  title={m.__optimistic ? "Sending..." : undefined}
                  style={m.__optimistic ? { opacity: 0.6 } : undefined}
                >
                  {m.text}
                </div>
              </div>
            );
          })}
          {typingFrom && (
            <div className={`${styles.msgRow} ${styles.leftAlign}`}>
              <img className={styles.rowAvatar} src={peer ? currentAvatar : FALLBACK_AVATAR} alt="" />
              <div className={`${styles.bubble} ${styles.other}`}>typing…</div>
            </div>
          )}
        </div>

        <form onSubmit={send} className={styles.composer} autoComplete="off">
          <input
            placeholder="Write message"
            value={text}
            onChange={(e) => onChangeText(e.target.value)}
            className={styles.input}
            autoComplete="off"
            disabled={!peer}
          />
          <button type="submit" className={styles.sendBtn} disabled={!peer || !text.trim()}>
            Send
          </button>
        </form>
      </section>
    </div>
  );
};

export default MessagesPage;
