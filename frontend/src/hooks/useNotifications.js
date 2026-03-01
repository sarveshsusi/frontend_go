import { useEffect, useCallback, useRef } from "react";
import { getUnreadCount } from "../api/notification.api";

/**
 * Custom hook for managing real-time notifications
 * Polls the server for unread notification count
 * and provides methods to handle notification updates
 */
export function useNotifications() {
  const pollingIntervalRef = useRef(null);
  const handlersRef = useRef([]);

  /**
   * Subscribe to notification updates
   * Callback receives { unreadCount, notifications }
   */
  const subscribe = useCallback((handler) => {
    handlersRef.current.push(handler);
    return () => {
      handlersRef.current = handlersRef.current.filter(h => h !== handler);
    };
  }, []);

  /**
   * Notify all subscribers of updates
   */
  const notify = useCallback((data) => {
    handlersRef.current.forEach(handler => {
      try {
        handler(data);
      } catch (error) {
        console.error("Notification handler error:", error);
      }
    });
  }, []);

  /**
   * Start polling for unread count
   */
  const startPolling = useCallback((interval = 10000) => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
    }

    // Initial fetch
    const fetchUnreadCount = async () => {
      try {
        const res = await getUnreadCount();
        notify({
          unreadCount: res.data.unread_count || 0,
        });
      } catch (error) {
        console.error("Failed to fetch unread count:", error);
      }
    };

    fetchUnreadCount();

    // Set up polling
    pollingIntervalRef.current = setInterval(fetchUnreadCount, interval);
  }, [notify]);

  /**
   * Stop polling
   */
  const stopPolling = useCallback(() => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  }, []);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      stopPolling();
    };
  }, [stopPolling]);

  return {
    subscribe,
    notify,
    startPolling,
    stopPolling,
  };
}
