import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import api, { WS_BASE_URL } from "../services/api";
import { useAuth } from "./AuthContext";

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [wsConnected, setWsConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState(null);
  const wsRef = useRef(null);
  const reconnectTimer = useRef(null);
  const failCountRef = useRef(0);

  const loadNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const { data } = await api.get("/api/notifications");
      setNotifications(data.items || []);
      setUnreadCount(data.unread_count || 0);
    } catch {
      // ignore transient error
    }
  }, [user]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  // Fallback polling when WebSockets are unavailable (e.g. serverless hosts like Vercel)
  useEffect(() => {
    if (!user || wsConnected) return;
    const poll = setInterval(() => {
      loadNotifications();
    }, 15000);
    return () => clearInterval(poll);
  }, [user, wsConnected, loadNotifications]);

  useEffect(() => {
    if (!user) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setWsConnected(false);
      failCountRef.current = 0;
      return;
    }

    let cancelled = false;
    const connect = () => {
      const token = localStorage.getItem("rqv_token");
      if (!token || cancelled || !WS_BASE_URL || failCountRef.current >= 2) return;

      try {
        const ws = new WebSocket(`${WS_BASE_URL}/ws/notifications?token=${encodeURIComponent(token)}`);
        wsRef.current = ws;

        ws.onopen = () => {
          failCountRef.current = 0;
          setWsConnected(true);
        };

        ws.onmessage = (evt) => {
          try {
            const payload = JSON.parse(evt.data);
            if (payload.type === "notification") {
              setNotifications((prev) => [payload, ...prev]);
              setUnreadCount((c) => c + 1);
              setLastEvent(payload);
            }
          } catch {
            // ignore pong
          }
        };

        ws.onclose = () => {
          setWsConnected(false);
          failCountRef.current += 1;
          if (!cancelled && failCountRef.current < 2) {
            reconnectTimer.current = setTimeout(connect, 4000);
          }
        };
      } catch {
        setWsConnected(false);
      }
    };

    connect();
    const pingInterval = setInterval(() => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send("ping");
      }
    }, 25000);

    return () => {
      cancelled = true;
      clearInterval(pingInterval);
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, [user]);

  const markRead = async (id) => {
    await api.patch(`/api/notifications/${id}/read`);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const markAllRead = async () => {
    await api.post("/api/notifications/read-all");
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        wsConnected,
        lastEvent,
        refresh: loadNotifications,
        loadNotifications,
        markRead,
        markAllRead,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  return useContext(NotificationContext);
}
