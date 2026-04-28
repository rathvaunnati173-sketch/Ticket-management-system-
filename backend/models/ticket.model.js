import mongoose from "mongoose";
import { ALL_SUBCATEGORIES, MAIN_CATEGORIES } from "../utils/ticketCategories.js";

/**
 * Ticket Model - Complete Professional Schema
 * Tracks all ticket-related information with comprehensive audit trail
 */
const ticketSchema = new mongoose.Schema(
  {
    // ============= BASIC INFORMATION =============
    title: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },

    description: {
      type: String,
      required: true,
    },

    // Backwards-compatible category field (stores the subcategory)
    category: {
      type: String,
      required: true,
      enum: ALL_SUBCATEGORIES,
      index: true,
    },

    // New hierarchical category fields
    mainCategory: {
      type: String,
      enum: MAIN_CATEGORIES,
      default: null,
      index: true,
    },

    subCategory: {
      type: String,
      enum: ALL_SUBCATEGORIES,
      default: null,
      index: true,
    },

    // ============= TICKET ROUTING & ASSIGNMENT =============
    // Ticket Creator (User)
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // Owning service provider company (for multi-company separation)
    serviceProvider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceProvider",
      index: true,
      default: null,
    },

    // Optional: originating client company (for client portal scoping/reporting)
    clientCompany: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ClientCompany",
      index: true,
      default: null,
    },

    // Currently assigned engineer
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },

    // Assignment history for audit trail
    assignmentHistory: [
      {
        engineer: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        assignedAt: Date,
        assignedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        reason: String,
        unassignedAt: Date,
        unassignReason: String,
      },
    ],

    // ============= STATUS TRACKING =============
    status: {
      type: String,
      enum: [
        "Open",
        "Assigned",
        "In Progress",
        "WaitingForUserConfirmation",
        "ApprovedByUser",
        "Reopened",
        "Closed",
      ],
      default: "Open",
      index: true,
    },

    // Priority level
    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Critical"],
      default: "Low",
      index: true,
    },

    // ============= TIMESTAMPS & DURATION TRACKING =============
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },

    // When engineer starts working on the ticket
    startedAt: {
      type: Date,
      default: null,
    },

    // When ticket was marked as resolved
    resolvedAt: {
      type: Date,
      default: null,
    },

    // When ticket was closed by boss/user
    closedAt: {
      type: Date,
      default: null,
    },

    updatedAt: {
      type: Date,
      default: Date.now,
    },

    // ============= RESOLUTION DETAILS =============
    engineerProofImage: {
      type: String,
      default: "",
    },

    engineerComment: {
      type: String,
      default: "",
    },

    solvedAt: {
      type: Date,
      default: null,
    },

    // Proof of resolution
    proofs: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Proof",
      },
    ],

    // Internal comments (visible to engineers and boss only)
    internalComments: [
      {
        author: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        authorRole: {
          type: String,
          enum: ["engineer", "boss"],
        },
        text: {
          type: String,
          required: true,
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
        isEdited: Boolean,
        editedAt: Date,
      },
    ],

    // Public comments (visible to all)
    publicComments: [
      {
        author: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        text: {
          type: String,
          required: true,
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
        isEdited: Boolean,
        editedAt: Date,
      },
    ],

    // ============= USER ACKNOWLEDGEMENT =============
    userAcknowledgement: {
      acknowledged: {
        type: Boolean,
        default: false,
      },
      acknowledgedAt: Date,
      acknowledgementNotes: String,
    },

    // ============= SATISFACTION & FEEDBACK =============
    satisfaction: {
      rating: {
        type: Number,
        min: 1,
        max: 5,
      },
      feedback: String,
      ratedAt: Date,
      ratedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    },

    // ============= INVOICE DETAILS =============
    billingAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    billingStatus: {
      type: String,
      enum: ["Pending", "Paid"],
      default: "Pending",
    },

    billingDescription: {
      type: String,
      default: "",
    },

    billingGeneratedDate: {
      type: Date,
      default: null,
    },

    paymentScreenshot: {
      type: String,
      default: "",
    },

    paymentDate: {
      type: Date,
      default: null,
    },

    transactionId: {
      type: String,
      default: "",
    },

    paymentStatus: {
      type: String,
      enum: ["None", "Submitted", "Verified"],
      default: "None",
    },

    invoice: {
      invoiceNumber: String,
      amount: {
        type: Number,
        default: 0,
      },
      issued: {
        type: Boolean,
        default: false,
      },
      issuedAt: Date,
      issuedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
      paidAt: Date,
      paymentMethod: String,
      notes: String,
    },

    // ============= PERFORMANCE METRICS =============
    metrics: {
      // Time from creation to resolution in milliseconds
      resolutionTime: Number,
      // Time from creation to assignment
      timeToAssign: Number,
      // Time from assignment to start work
      timeToStart: Number,
      // Flag for SLA violations
      slaViolated: Boolean,
      slaViolationReason: String,
    },

    // ============= ADDITIONAL FIELDS =============
    // Tag system for better organization
    tags: [String],

    // Department or location
    department: String,

    // Estimated resolution time (in hours)
    estimatedResolutionTime: Number,

    // Custom fields for extensibility
    customFields: mongoose.Schema.Types.Mixed,

    // Is this ticket a duplicate
    isDuplicate: {
      type: Boolean,
      default: false,
    },

    // Reference to parent ticket if it's a duplicate
    duplicateOf: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Ticket",
    },

    // Related tickets
    relatedTickets: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Ticket",
      },
    ],

    // Attachment references
    attachments: [
      {
        filename: String,
        filePath: String,
        uploadedAt: Date,
        uploadedBy: mongoose.Schema.Types.ObjectId,
      },
    ],
  },
  {
    timestamps: true,
  }
);

// ============= INDEXES FOR PERFORMANCE =============
// Composite indexes for common queries
ticketSchema.index({ user: 1, createdAt: -1 });
ticketSchema.index({ serviceProvider: 1, createdAt: -1 });
ticketSchema.index({ assignedTo: 1, status: 1 });
ticketSchema.index({ status: 1, priority: -1 });
ticketSchema.index({ user: 1, status: 1 });
ticketSchema.index({ category: 1, status: 1 });

// For analytics
ticketSchema.index({ createdAt: -1 });
ticketSchema.index({ resolvedAt: -1 });

const Ticket = mongoose.model("Ticket", ticketSchema);

export default Ticket;
