import Notification from "../models/notification.model.js";
import { asyncHandler } from "../middleware/errorHandler.js";

/**
 * NOTIFICATION CONTROLLER
 * Handles all notification-related operations
 */

// ============= GET USER NOTIFICATIONS =============
export const getUserNotifications = asyncHandler(async (req, res) => {
  const { unreadOnly = false, limit = 20, page = 1 } = req.query;

  const filter = { user: req.user._id };

  if (unreadOnly === "true") {
    filter.isRead = false;
  }

  const skip = (page - 1) * limit;

  const notifications = await Notification.find(filter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit))
    .populate("ticket", "title status")
    .populate("triggeredBy", "name email");

  const total = await Notification.countDocuments(filter);
  const unreadCount = await Notification.countDocuments({
    user: req.user._id,
    isRead: false,
  });

  res.status(200).json({
    success: true,
    unreadCount,
    pagination: {
      total,
      pages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      perPage: parseInt(limit),
    },
    notifications,
  });
});

// ============= MARK NOTIFICATION AS READ =============
export const markNotificationAsRead = asyncHandler(async (req, res) => {
  const { notificationId } = req.params;

  const notification = await Notification.findById(notificationId);

  if (!notification) {
    return res.status(404).json({
      success: false,
      message: "Notification not found",
    });
  }

  if (notification.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: "Unauthorized",
    });
  }

  notification.isRead = true;
  await notification.save();

  res.status(200).json({
    success: true,
    message: "Notification marked as read",
  });
});

// ============= MARK ALL NOTIFICATIONS AS READ =============
export const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { user: req.user._id, isRead: false },
    { isRead: true }
  );

  res.status(200).json({
    success: true,
    message: "All notifications marked as read",
  });
});

// ============= DELETE NOTIFICATION =============
export const deleteNotification = asyncHandler(async (req, res) => {
  const { notificationId } = req.params;

  const notification = await Notification.findById(notificationId);

  if (!notification) {
    return res.status(404).json({
      success: false,
      message: "Notification not found",
    });
  }

  if (notification.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: "Unauthorized",
    });
  }

  await Notification.findByIdAndDelete(notificationId);

  res.status(200).json({
    success: true,
    message: "Notification deleted",
  });
});

// ============= GET NOTIFICATION PREFERENCES =============
export const getNotificationPreferences = asyncHandler(async (req, res) => {
  // Placeholder for user notification preferences
  // Can be extended to store user preference for which types of notifications to receive
  res.status(200).json({
    success: true,
    preferences: {
      emailNotifications: true,
      pushNotifications: true,
      types: {
        ticket_created: true,
        ticket_assigned: true,
        status_changed: true,
        comment_added: true,
        proof_uploaded: true,
        ticket_resolved: true,
        ticket_closed: true,
        reassigned: true,
      },
    },
  });
});

// ============= GET UNREAD COUNT =============
export const getUnreadCount = asyncHandler(async (req, res) => {
  const unreadCount = await Notification.countDocuments({
    user: req.user._id,
    isRead: false,
  });

  res.status(200).json({
    success: true,
    unreadCount,
  });
});
