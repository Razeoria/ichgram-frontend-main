import { useState, type MouseEvent, useCallback, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";

import { selectAuthUser } from "../../redux/auth/auth-selectors";
import { logout } from "../../redux/auth/auth-thunks";
import type { AppDispatch } from "../../redux/store";

import Button from "../../layouts/Button/Button";
import styles from "./SideNav.module.css";

type MenuItem = {
  label: string;
  icon: string;
  iconFilled: string;
  isAvatar?: boolean;
};

const menuItems: MenuItem[] = [
  { label: "Home",         icon: "/icon-home.svg",     iconFilled: "/icon-home-filled.svg" },
  { label: "Search",       icon: "/icon-search.svg",   iconFilled: "/icon-search-filled.svg" },
  { label: "Explore",      icon: "/icon-discover.svg", iconFilled: "/icon-discover-filled.svg" },
  { label: "Messages",     icon: "/icon-direct.svg",   iconFilled: "/icon-direct-filled.svg" },
  { label: "Notification", icon: "/icon-bell.svg",     iconFilled: "/icon-bell-filled.svg" },
  { label: "Create",       icon: "/icon-compose.svg",  iconFilled: "/icon-compose-filled.svg" },
  { label: "Profile",      icon: "/icon-ichlogo.png",  iconFilled: "/icon-ichlogo.png", isAvatar: true },
];

interface SideNavProps {
  onToggleNotifications: () => void;
  onToggleSearch: () => void;
}

const BACKEND = import.meta.env.VITE_BACKEND_URL || "http://localhost:3000";
const toAbsoluteUrl = (url?: string) => {
  if (!url) return "/n-icon.jpg";
  if (/^(?:https?:)?\/\//i.test(url) || url.startsWith("data:")) return url;
  return url.startsWith("/") ? `${BACKEND}${url}` : `${BACKEND}/uploads/${url}`;
};

// безопасный “геттер” аватара без any
const getUserAvatar = (u: unknown): string | undefined => {
  if (!u || typeof u !== "object") return undefined;
  const obj = u as Record<string, unknown>;
  const candidates = [obj.avatarURL, obj.avatarUrl, obj.avatar];
  for (const c of candidates) if (typeof c === "string" && c) return c;
  return undefined;
};

export default function SideNav({ onToggleNotifications, onToggleSearch }: SideNavProps) {
  const [hovered, setHovered] = useState<string | null>(null);
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const location = useLocation();
  const currentUser = useSelector(selectAuthUser);

  const avatar = useMemo(
    () => toAbsoluteUrl(getUserAvatar(currentUser)),
    [currentUser]
  );

  const handleLogout = useCallback(async () => {
    await dispatch(logout());
    navigate("/");
  }, [dispatch, navigate]);

  const handleMenuClick = useCallback(
    (label: string, e?: MouseEvent) => {
      e?.preventDefault();
      const routes: Record<string, () => void> = {
        Home: () => navigate("/dashboard"),
        Notification: onToggleNotifications,
        Search: onToggleSearch,
        Explore: () => navigate("/explore"),
        Create: () =>
          navigate("/create-new-post", {
            state: { background: location },
          }),
        Profile: () => currentUser && navigate(`/users/${currentUser.username}`),
        Messages: () => navigate("/messages"),
      };
      routes[label]?.();
    },
    [navigate, onToggleNotifications, onToggleSearch, location, currentUser]
  );

  const isActive = useCallback(
    (label: string) => {
      const path = location.pathname;
      switch (label) {
        case "Home":
          return path.startsWith("/dashboard");
        case "Explore":
          return path.startsWith("/explore");
        case "Messages":
          return path.startsWith("/messages");
        case "Profile":
          return currentUser ? path.startsWith(`/users/${currentUser.username}`) : false;
        case "Search":
          return false;
        case "Notification":
          return false;
        case "Create":
          return path.startsWith("/create-new-post");
        default:
          return false;
      }
    },
    [location.pathname, currentUser]
  );

  const onKeyActivate = (label: string) => (ev: React.KeyboardEvent<HTMLAnchorElement>) => {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      handleMenuClick(label);
    }
  };

  return (
    <aside className={styles.sidenav}>
      <div className={styles.logoWrapper}>
        <img src="/logo.svg" alt="ICHGRAM" className={styles.logo} loading="lazy" decoding="async" />
      </div>

      <nav className={styles.nav} aria-label="Main">
        {menuItems.map(({ label, icon, iconFilled, isAvatar }) => {
          const active = isActive(label);
          const iconSrc = isAvatar ? avatar : hovered === label || active ? iconFilled : icon;
          const iconClass = isAvatar ? styles.avatarIcon : styles.icon;

          return (
            <a
              key={label}
              href="#"
              className={styles.navItem}
              onMouseEnter={() => setHovered(label)}
              onMouseLeave={() => setHovered(null)}
              onClick={(e) => handleMenuClick(label, e)}
              onKeyDown={onKeyActivate(label)}
              title={label}
              aria-current={active ? "page" : undefined}
              role="menuitem"
            >
              <img src={iconSrc} alt="" className={iconClass} aria-hidden="true" />
              <span>{label}</span>
            </a>
          );
        })}
      </nav>

      <div className={styles.logoutWrapper}>
        <Button text="Log out" color="danger" onClick={handleLogout} />
      </div>
    </aside>
  );
}


