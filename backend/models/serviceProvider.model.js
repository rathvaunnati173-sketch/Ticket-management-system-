import mongoose from "mongoose";

/**
 * Service Provider Model
 * Represents the internal company providing support services
 * Single instance - the platform owner
 */
const serviceProviderSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    // Company logo (public URL or relative static path under /uploads)
    logo: {
      type: String,
      default: "",
      trim: true,
    },
    companyType: {
      type: String,
      enum: [
        "Hardware",
        "Maintenance / Facility Support",
        "Software",
        "General Support",
        "Other",
      ],
      default: "Other",
      index: true,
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
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String,
    },
    logo: {
      type: String, // URL to logo image
    },
    website: {
      type: String,
    },
    settings: {
      slaResponseTime: { type: Number, default: 4 }, // hours
      slaResolutionTime: { type: Number, default: 24 }, // hours
      autoAssign: { type: Boolean, default: true },
      workingHours: {
        start: { type: String, default: "09:00" },
        end: { type: String, default: "18:00" },
        timezone: { type: String, default: "UTC" },
      },
      businessDays: {
        type: [String],
        default: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      },
    },
    branding: {
      primaryColor: { type: String, default: "#6B8FA3" },
      secondaryColor: { type: String, default: "#5A7C8E" },
      logoUrl: String,
      faviconUrl: String,
    },
    subscription: {
      plan: {
        type: String,
        enum: ["starter", "basic", "pro", "enterprise"],
        default: "starter",
      },
      status: {
        type: String,
        enum: ["active", "trial", "expired", "suspended"],
        default: "trial",
      },
      startedAt: { type: Date, default: Date.now },
      expiresAt: Date,
      maxCompanies: { type: Number, default: 10 },
      maxEngineers: { type: Number, default: 5 },
    },
    isActive: {
      type: Boolean,
      default: true,
    },

    // Default support company for legacy/unscoped users (only one should be true)
    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Ensure only one default service provider
serviceProviderSchema.index(
  { isDefault: 1 },
  {
    unique: true,
    partialFilterExpression: { isDefault: true },
  }
);

const ServiceProvider = mongoose.model("ServiceProvider", serviceProviderSchema);
export default ServiceProvider;
