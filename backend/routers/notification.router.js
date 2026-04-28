import express from "express";
import { protectRoute } from "../middleware/protectRoute.js";
import {
  getUserNotifications,
  markNotificationAsRead,
  markAllAsRead,
  deleteNotification,
  getNotificationPreferences,
  getUnreadCount,
} from "../controllers/notification.controller.js";

const notificationRouter = express.Router();

// All routes require authentication
notificationRouter.use(protectRoute);

// ============= NOTIFICATION RETRIEVAL =============
// Get all notifications for user
notificationRouter.get("/", getUserNotifications);

// Get unread count only
notificationRouter.get("/unread/count", getUnreadCount);

// Get notification preferences
notificationRouter.get("/preferences", getNotificationPreferences);

// ============= NOTIFICATION ACTIONS =============
// Mark single notification as read
notificationRouter.put("/:notificationId/read", markNotificationAsRead);

// Mark all notifications as read
notificationRouter.put("/read/all", markAllAsRead);

// Delete notification
notificationRouter.delete("/:notificationId", deleteNotification);

export default notificationRouter;
