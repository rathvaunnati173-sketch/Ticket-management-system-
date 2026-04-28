import mongoose from "mongoose";

/**
 * Status History Model
 * Tracks all status changes for a ticket for audit trail and analytics
 */
const statusHistorySchema = new mongoose.Schema(
  {
    ticket: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Ticket",
      required: true,
      index: true,
    },

    // Previous and current status
    previousStatus: {
      type: String,
      enum: [
        "Open",
        "Assigned",
        "In Progress",
        "Resolved",
        "WaitingForUserConfirmation",
        "ApprovedByUser",
        "Reopened",
        "Closed",
      ],
      required: true,
    },

    currentStatus: {
      type: String,
      enum: [
        "Open",
        "Assigned",
        "In Progress",
        "Resolved",
        "WaitingForUserConfirmation",
        "ApprovedByUser",
        "Reopened",
        "Closed",
      ],
      required: true,
    },

    // Who made the change
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    changedByRole: {
      type: String,
      enum: [
        "user",
        "User",
        "client_user",
        "engineer",
        "Engineer",
        "sp_engineer",
        "boss",
        "Boss",
        "admin",
        "Admin",
        "sp_admin",
        "sp_manager",
        "mainAdmin",
        "mainadmin",
        "companyAdmin",
      ],
      required: true,
    },

    // Reason for status change (optional)
    reason: {
      type: String,
      trim: true,
    },

    // Additional metadata
    metadata: {
      timestamp: {
        type: Date,
        default: Date.now,
        index: true,
      },
      ipAddress: String,
      userAgent: String,
    },
  },
  {
    timestamps: true,
  }
);

// Index for efficient queries
statusHistorySchema.index({ ticket: 1, createdAt: -1 });

const StatusHistory = mongoose.model("StatusHistory", statusHistorySchema);
export default StatusHistory;
