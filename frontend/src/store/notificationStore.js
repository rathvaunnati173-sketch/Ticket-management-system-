import { create } from "zustand";
import toast from "react-hot-toast";
import api from "../lib/api.js";

export const useNotificationStore = create((set, get) => ({
  // State
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  error: null,

  // Fetch Notifications
  fetchNotifications: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get("/notifications");
      set({
        notifications: response.data.notifications || [],
        unreadCount: response.data.unreadCount || 0,
        isLoading: false,
      });
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error fetching notifications",
        isLoading: false,
      });
      // Don't show toast for notification errors to avoid spam
      console.error(error.response?.data?.message || "Error fetching notifications");
    }
  },

  // Mark Notification as Read
  markAsRead: async (notificationId) => {
    set({ isLoading: true, error: null });
    try {
      await api.put(`/notifications/${notificationId}/read`);
      set((state) => ({
        notifications: state.notifications.map((n) =>
          n._id === notificationId ? { ...n, isRead: true } : n
        ),
        unreadCount: Math.max(0, state.unreadCount - 1),
        isLoading: false,
      }));
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error marking notification as read",
        isLoading: false,
      });
      console.error(error.response?.data?.message || "Error marking notification as read");
    }
  },

  // Mark All Notifications as Read
  markAllAsRead: async () => {
    set({ isLoading: true, error: null });
    try {
      await api.put("/notifications/read/all");
      set((state) => ({
        notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
        unreadCount: 0,
        isLoading: false,
      }));
      toast.success("All notifications marked as read");
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error marking notifications as read",
        isLoading: false,
      });
      toast.error(error.response?.data?.message || "Error marking notifications as read");
    }
  },

  // Delete Notification
  deleteNotification: async (notificationId) => {
    set({ isLoading: true, error: null });
    try {
      await api.delete(`/notifications/${notificationId}`);
      set((state) => ({
        notifications: state.notifications.filter((n) => n._id !== notificationId),
        unreadCount: state.notifications.find((n) => n._id === notificationId && !n.isRead)
          ? Math.max(0, state.unreadCount - 1)
          : state.unreadCount,
        isLoading: false,
      }));
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error deleting notification",
        isLoading: false,
      });
      toast.error(error.response?.data?.message || "Error deleting notification");
    }
  },

  // Clear Notifications
  clearNotifications: () => {
    set({ notifications: [], unreadCount: 0 });
  },

  startPolling: (intervalMs = 30000) => {
    get().fetchNotifications();
    const intervalId = setInterval(() => {
      get().fetchNotifications();
    }, intervalMs);
    return intervalId;
  },

  stopPolling: (intervalId) => {
    if (intervalId) {
      clearInterval(intervalId);
    }
  },
}));
