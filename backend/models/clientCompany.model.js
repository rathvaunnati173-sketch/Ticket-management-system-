import mongoose from "mongoose";

/**
 * Client Company Model
 * Represents external companies that use the ticketing service
 */
const clientCompanySchema = new mongoose.Schema(
  {
    // Company Information
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    website: {
      type: String,
    },
    industry: {
      type: String,
      enum: [
        "Technology",
        "Healthcare",
        "Finance",
        "Education",
        "Manufacturing",
        "Retail",
        "Government",
        "Non-Profit",
        "Other",
      ],
      default: "Other",
    },
    
    // Address
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String,
    },
    
    // Company Logo
    logo: {
      type: String,
    },
    
    // Link to Service Provider
    serviceProvider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceProvider",
      required: true,
    },
    
    // Contract & Subscription
    contract: {
      plan: {
        type: String,
        enum: ["basic", "standard", "premium", "enterprise"],
        default: "basic",
      },
      startDate: { type: Date, default: Date.now },
      endDate: Date,
      monthlyTicketLimit: { type: Number, default: 50 },
      priority: {
        type: String,
        enum: ["low", "medium", "high", "critical"],
        default: "medium",
      },
      customSla: {
        responseTime: Number, // hours (null = use SP default)
        resolutionTime: Number, // hours
      },
    },
    
    // Usage Tracking
    usage: {
      currentMonthTickets: { type: Number, default: 0 },
      totalTickets: { type: Number, default: 0 },
      lastResetDate: { type: Date, default: Date.now },
    },
    
    // Billing Information
    billing: {
      contactName: String,
      contactEmail: String,
      contactPhone: String,
      paymentTerms: {
        type: String,
        enum: ["net15", "net30", "net45", "prepaid"],
        default: "net30",
      },
      taxId: String,
      billingAddress: {
        street: String,
        city: String,
        state: String,
        zipCode: String,
        country: String,
      },
    },
    
    // Status
    status: {
      type: String,
      enum: ["pending", "active", "suspended", "cancelled"],
      default: "pending",
    },
    
    // Registration
    registeredAt: {
      type: Date,
      default: Date.now,
    },
    approvedAt: Date,
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    
    // Notes (internal use by SP)
    internalNotes: {
      type: String,
    },
    
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Index for faster queries
clientCompanySchema.index({ serviceProvider: 1, status: 1 });

const ClientCompany = mongoose.model("ClientCompany", clientCompanySchema);
export default ClientCompany;
