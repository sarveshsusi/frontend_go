import { useState, useEffect, useRef } from "react";
import { Bell, X, Check, CheckCircle2 } from "lucide-react";
import { getNotifications, getUnreadCount, markAsRead, markAllAsRead } from "../api/notification.api";
import { useAuth } from "../auth/useAuth";
import "./NotificationBell.css";

export function NotificationBell() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const bellRef = useRef(null);

  // Load notifications
  const loadNotifications = async () => {
    try {
      setLoading(true);
      const res = await getNotifications(1, 10);
      const notifs = res.data?.notifications || [];
      console.log("[NotificationBell] Loaded notifications:", notifs.length, notifs);
      setNotifications(Array.isArray(notifs) ? notifs : []);
    } catch (error) {
      console.error("[NotificationBell] Failed to load notifications:", error);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  // Load unread count
  const loadUnreadCount = async () => {
    try {
      const res = await getUnreadCount();
      const count = res.data?.unread_count || 0;
      console.log("[NotificationBell] Unread count:", count);
      setUnreadCount(count);
    } catch (error) {
      console.error("[NotificationBell] Failed to load unread count:", error);
    }
  };

  // Initial load
  useEffect(() => {
    if (user) {
      loadUnreadCount();
      loadNotifications();
      
      // Refresh every 10 seconds for real-time updates
      const interval = setInterval(() => {
        loadUnreadCount();
      }, 10000);

      return () => clearInterval(interval);
    }
  }, [user]);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen]);

  const handleNotificationClick = async (notification) => {
    if (!notification.is_read) {
      try {
        await markAsRead(notification.id);
        setNotifications(
          notifications.map(n =>
            n.id === notification.id ? { ...n, is_read: true } : n
          )
        );
        setUnreadCount(Math.max(0, unreadCount - 1));
      } catch (error) {
        console.error("Failed to mark as read:", error);
      }
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead();
      setNotifications(
        notifications.map(n => ({ ...n, is_read: true }))
      );
      setUnreadCount(0);
    } catch (error) {
      console.error("Failed to mark all as read:", error);
    }
  };

  return (
    <div ref={bellRef} className="notification-bell-container">
      {/* Bell Icon */}
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) {
            loadNotifications();
          }
        }}
        className="notification-bell-button"
        title="Notifications"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="notification-badge">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Panel */}
      {isOpen && (
        <div className="notification-panel">
          {/* Header */}
          <div className="notification-header">
            <h3>Notifications</h3>
            <div className="notification-header-actions">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  className="mark-all-read-btn"
                  title="Mark all as read"
                >
                  <CheckCircle2 size={16} />
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="close-btn"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Notifications List */}
          <div className="notification-list">
            {loading ? (
              <div className="notification-loading">Loading...</div>
            ) : notifications.length === 0 ? (
              <div className="notification-empty">No notifications</div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`notification-item ${
                    notification.is_read ? "read" : "unread"
                  }`}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <div className="notification-content">
                    <div className="notification-title">
                      {notification.title}
                      {!notification.is_read && (
                        <span className="unread-dot"></span>
                      )}
                    </div>
                    <p className="notification-message">
                      {notification.message}
                    </p>
                    {notification.old_status && notification.new_status && (
                      <div className="notification-status-change">
                        <span className="old-status">{notification.old_status}</span>
                        <span className="arrow">→</span>
                        <span className="new-status">{notification.new_status}</span>
                      </div>
                    )}
                    <span className="notification-time">
                      {new Date(notification.created_at).toLocaleDateString()} {" "}
                      {new Date(notification.created_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  {notification.is_read && (
                    <Check size={14} className="read-icon" />
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
