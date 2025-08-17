import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import type { AppDispatch } from "../../redux/store";
import { selectToken } from "../../redux/auth/auth-selectors";
import { logout, getCurrent } from "../../redux/auth/auth-thunks";
import AppNavigation from "../AppNavigation";
import Footer from "../Footer/Footer";
import SideNav from "../SideNav/SideNav";
import AlertsPanel from "../AlertsPanel/AlertsPanel";
import Search from "../Search/Search";
import { setAuthHeader } from "../../shared/api/setAuthHeader";
import { getSocket, disconnectSocket } from "../../shared/socket";
import "../../styles/reset.css";
import "../../styles/variables.css";
import "../../styles/common.css";
import styles from "./AppShell.module.css";

type Panel = "notifications" | "search";

function AppShell() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const token = useSelector(selectToken);

  const [openPanel, setOpenPanel] = useState<Panel | null>(null);

  const isAuthed = !!token;
  const isNotificationsOpen = openPanel === "notifications";
  const isSearchOpen = openPanel === "search";

  const togglePanel = useCallback((panel: Panel) => {
    setOpenPanel((prev) => (prev === panel ? null : panel));
  }, []);

  const closePanels = useCallback(() => setOpenPanel(null), []);

  //  Auth bootstrap ———
  useEffect(() => {
    if (!token) return;

    setAuthHeader(token);

    dispatch(getCurrent())
      .unwrap()
      .catch((err) => {
        const msg = typeof err === "string" ? err : (err?.message as string | undefined);
        if (msg?.includes("jwt expired") || msg?.includes("Unauthorized") || msg?.includes("401")) {
          dispatch(logout());
          navigate("/login", { replace: true });
        }
      });
  }, [token, dispatch, navigate]);

  // ——— Socket bootstrap ———
  useEffect(() => {
    if (!token) {
      disconnectSocket();
      return;
    }

    const socket = getSocket(token);
    const onConnect = () => {};
    socket.on("connect", onConnect);

    return () => {
      socket.off("connect", onConnect);
      // disconnectSocket вызываем при отсутствии токена/логауте
    };
  }, [token]);

  // Мемоизируем пропсы для побочных панелей (чтоб не пересоздавать функции)
  const sidenavHandlers = useMemo(
    () => ({
      onToggleNotifications: () => togglePanel("notifications"),
      onToggleSearch: () => togglePanel("search"),
    }),
    [togglePanel]
  );

  return (
    <>
      {isAuthed && (
        <div className={styles.appLayout}>
          <SideNav {...sidenavHandlers} />

          <AlertsPanel isOpen={isNotificationsOpen} onClose={closePanels} />
          <Search isOpen={isSearchOpen} onClose={closePanels} />

          <div className={styles.mainContent}>
            <AppNavigation />
          </div>
        </div>
      )}

      {!isAuthed && <AppNavigation />}

      {isAuthed && <Footer />}
    </>
  );
}

export default AppShell;
