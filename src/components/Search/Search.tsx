import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";

import DropdownMenu from "../../layouts/DropdownMenu/DropdownMenu";
import { searchUsers } from "../../shared/api/profile-api";
import styles from "./Search.module.css";

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

interface User {
  _id: string;
  username: string;
  fullname: string;
  avatarUrl?: string;
}

const BACKEND = import.meta.env.VITE_BACKEND_URL || "";

const resolveAvatar = (raw?: string) => {
  if (!raw || !raw.trim()) return "/n-icon.jpg";
  if (/^(?:https?:)?\/\//i.test(raw) || raw.startsWith("data:")) return raw;
  return `${BACKEND}${raw.startsWith("/") ? raw : `/${raw}`}`;
};

const RECENTS_KEY = "search:recentUsers";

const Search: React.FC<Props> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<User[]>([]);
  const [recentSearches, setRecentSearches] = useState<User[]>([]);

  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  // подхватить recent из localStorage один раз
  useEffect(() => {
    try {
      const raw = localStorage.getItem(RECENTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setRecentSearches(parsed.slice(0, 5));
      }
    } catch {}
  }, []);

  // сброс при закрытии + автофокус при открытии
  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      setResults([]);
      return;
    }
    // автофокус через небольшой тик
    const id = setTimeout(() => inputRef.current?.focus(), 0);
    return () => clearTimeout(id);
  }, [isOpen]);

  // поиск c debounce + защита от гонок
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        const data = await searchUsers(query.trim());
        if (!cancelled && Array.isArray(data)) setResults(data);
      } catch (err) {
        if (!cancelled) setResults([]);
        console.error("Ошибка при поиске:", err);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query]);

  const displayedList = useMemo(
    () => (query.trim() ? results : recentSearches),
    [query, results, recentSearches]
  );

  const selectUser = useCallback((user: User) => {
    navigate(`/users/${user.username}`);
    onClose();

    // обновить recent без дублей и сохранить
    setRecentSearches((prev) => {
      const next = [user, ...prev.filter((u) => u._id !== user._id)].slice(0, 5);
      try {
        localStorage.setItem(RECENTS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, [navigate, onClose]);

  // Enter в поле — выбрать первый в списке
  const onInputKeyDown: React.KeyboardEventHandler<HTMLInputElement> = (e) => {
    if (e.key === "Enter" && displayedList.length > 0) {
      e.preventDefault();
      selectUser(displayedList[0]);
    }
  };

  return (
    <DropdownMenu isOpen={isOpen} onClose={onClose} title="Search">
      <input
        ref={inputRef}
        type="text"
        placeholder="Search"
        className={styles.input}
        aria-label="Search users"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={onInputKeyDown}
        autoComplete="off"
      />

      {displayedList.length > 0 && (
        <>
          {!query.trim() && <p className={styles.subheading}>Recent</p>}

          <ul className={styles.list} role="listbox" aria-label="Search results">
            {displayedList.map((user) => (
              <li
                key={user._id}
                className={styles.item}
                tabIndex={0}
                role="option"
                onClick={() => selectUser(user)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    selectUser(user);
                  }
                }}
              >
                <img
                  src={resolveAvatar(user.avatarUrl)}
                  alt=""
                  className={styles.avatar}
                  loading="lazy"
                  decoding="async"
                  aria-hidden="true"
                />
                <div className={styles.userInfo}>
                  <p className={styles.username}>{user.username}</p>
                  <span className={styles.fullname}>{user.fullname}</span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </DropdownMenu>
  );
};

export default Search;

