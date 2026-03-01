import api from "./axios";

/* =====================
   NOTIFICATIONS
===================== */

export const getNotifications = (page = 1, pageSize = 20) =>
  api.get("/notifications", {
    params: { page, page_size: pageSize },
  });

export const getUnreadCount = () =>
  api.get("/notifications/unread");

export const markAsRead = (notificationId) =>
  api.put(`/notifications/${notificationId}/read`);

export const markAllAsRead = () =>
  api.put("/notifications/all/read");

export const getNotificationPreferences = () =>
  api.get("/notifications/preferences");

export const updateNotificationPreferences = (preferences) =>
  api.put("/notifications/preferences", preferences);
