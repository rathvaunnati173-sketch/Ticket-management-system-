import mongoose from "mongoose";

/**
 * Notification Model
 * System notifications for status changes and important events
 */
const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    ticket: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Ticket",
      required: true,
      index: true,
    },

    type: {
      type: String,
      enum: [
        "ticket_created",
        "ticket_assigned",
        "status_changed",
        "comment_added",
        "proof_uploaded",
        "ticket_resolved",
        "ticket_closed",
        "reassigned",
      ],
      required: true,
    },

    title: {
      type: String,
      required: true,
    },

    message: {
      type: String,
      required: true,
    },

    // Reference to the actor who triggered the notification
    triggeredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    // Mark as read
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },

    // Additional data related to the notification
    data: {
      previousStatus: String,
      newStatus: String,
      assignedEngineer: mongoose.Schema.Types.ObjectId,
      resolutionTime: Number, // in milliseconds
    },
  },
  {
    timestamps: true,
  }
);

// Index for efficient queries
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, isRead: 1 });

const Notification = mongoose.model("Notification", notificationSchema);
export default Notification;
