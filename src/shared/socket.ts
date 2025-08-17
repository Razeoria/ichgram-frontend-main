// src/shared/socket.ts
import { io, type Socket } from "socket.io-client";

let activeSocket: Socket | null = null;
let lastToken: string | null = null;

// тот же URL, что и для API/UPLOADS
const baseUrl =
  import.meta.env.VITE_BACKEND_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:3000";

export const getSocket = (token: string): Socket => {
  // если уже подключены с тем же токеном — вернуть
  if (activeSocket?.connected && lastToken === token) return activeSocket;

  // если токен сменился/соединение было — закрыть старый
  if (activeSocket) {
    try { activeSocket.disconnect(); } catch {}
    activeSocket = null;
  }

  lastToken = token;

  activeSocket = io(baseUrl, {
    path: "/socket.io",            // явно укажем путь
    auth: { token },               // ты уже передаёшь Bearer-токен через auth
    withCredentials: false,        // т.к. используем токен, а не httpOnly куки
    transports: ["websocket", "polling"],
    timeout: 8000,                 // чтобы не висело вечно при офлайне
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 800,
    reconnectionDelayMax: 4000,
    autoConnect: true,
  });

  // необязательно, но полезно для отладки
  activeSocket.on("connect_error", (err) => {
    // уберёт лишний шум в консоль; оставь одну строку
    console.warn("[socket] connect_error:", err?.message || err);
  });

  return activeSocket;
};

export const disconnectSocket = (): void => {
  if (!activeSocket) return;
  try { activeSocket.disconnect(); } catch {}
  activeSocket = null;
  lastToken = null;
};
