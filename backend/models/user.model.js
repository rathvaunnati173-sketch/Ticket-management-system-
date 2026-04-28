import mongoose from "mongoose";

/**
 * B2B Unified User Model
 * Supports both Client Portal and Service Provider Portal users
 * 
 * PORTALS:
 * - Client Portal: client_admin, client_user
 * - Service Provider Portal: sp_admin, sp_manager, sp_engineer
 */
const userSchema = new mongoose.Schema(
  {
    // Basic Information
    name: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },

    honorific: {
      type: String,
      enum: ["Mr.", "Miss.", "Mrs.", "Mx."],
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },

    password: {
      type: String,
      required: function requiredPassword() {
        return !this.mustSetPassword;
      },
    },

    phone: {
      type: String,
      trim: true,
    },

    avatar: {
      type: String, // URL to profile image
    },

    /**
     * ROLE SYSTEM
     * ===========
     * Client Portal Roles (External):
     * - client_admin: Can manage company employees, view all company tickets
     * - client_user: Can create and view own tickets
     * 
     * Service Provider Portal Roles (Internal):
     * - sp_admin: Full system access, manages companies and staff
     * - sp_manager: Manages engineers and assigns tickets
     * - sp_engineer: Works on assigned tickets
     */
    role: {
      type: String,
      enum: [
        // Client Portal Roles
        "client_admin",
        "client_user",
        // Service Provider Portal Roles
        "sp_admin",
        "sp_manager",
        "sp_engineer",
        // Legacy roles (for backward compatibility)
        "user",
        "engineer",
        "boss",
        "companyAdmin",
        "mainAdmin",
      ],
      required: true,
      index: true,
    },

    // Portal Type - derived from role
    portal: {
      type: String,
      enum: ["client", "service_provider"],
      required: function requiredPortal() {
        return ["client_admin", "client_user", "sp_admin", "sp_manager", "sp_engineer"].includes(this.role);
      },
      index: true,
    },

    // Company Affiliation
    // ===================
    // For Client Portal users: links to ClientCompany
    // For SP Portal users: links to ServiceProvider
    company: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "companyModel",
      required: function requiredCompany() {
        return ["client_admin", "client_user", "sp_admin", "sp_manager", "sp_engineer"].includes(this.role);
      },
      index: true,
    },
    
    companyModel: {
      type: String,
      enum: ["ClientCompany", "ServiceProvider"],
      required: function requiredCompanyModel() {
        return ["client_admin", "client_user", "sp_admin", "sp_manager", "sp_engineer"].includes(this.role);
      },
    },

    // Legacy user support-company selection (used when a user isn't linked to a ClientCompany yet)
    serviceProvider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceProvider",
      default: null,
      index: true,
    },

    // Account Status
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },

    isVerified: {
      type: Boolean,
      default: false,
    },

    // ROLE-SPECIFIC: Client User Fields
    // ==================================
    department: {
      type: String,
      trim: true,
    },
    
    jobTitle: {
      type: String,
      trim: true,
    },

    // ROLE-SPECIFIC: Engineer Fields (SP Portal)
    // ===========================================
    specialization: {
      type: String,
      trim: true,
      enum: [
        "General Support",
        "Hardware",
        "Software",
        "Network",
        "Database",
        "Security",
        "Infrastructure",

        // Smart Facility Support (broad specializations)
        "Electrical",
        "HVAC",
        "Plumbing",
        // Hardware Tech Support UI options (legacy)
        "Desktop Hardware",
        "Laptop Repair",
        "Printer / Scanner",
        "Peripheral Device",
        "Hardware Installation",

        // Hardware Tech Support (older stored values)
        "Desktop Hardware Engineer",
        "Laptop Repair Engineer",
        "Printer / Scanner Engineer",
        "Peripheral Device Engineer",
        "Hardware Installation Engineer",

        // Facility maintenance options (Smart Facility Support)
        "Electrical Maintenance Technician",
        "AC / HVAC Technician",
        "Plumbing Technician",
        "Carpenter / Door Maintenance Technician",
        "Facility Maintenance Technician",
      ],
    },

    // Track assigned tickets for engineers
    assignedTickets: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Ticket",
      },
    ],

    // Engineer performance metrics
    engineerStats: {
      totalTicketsAssigned: {
        type: Number,
        default: 0,
      },

      ticketsResolved: {
        type: Number,
        default: 0,
      },

      averageResolutionTime: {
        type: Number, // in hours
        default: 0,
      },

      satisfactionRating: {
        type: Number,
        min: 0,
        max: 5,
        default: 0,
      },

      isAvailable: {
        type: Boolean,
        default: true,
      },
    },

    // ROLE-SPECIFIC: SP Manager Fields
    // =================================
    managedEngineers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    // ROLE-SPECIFIC: SP Admin Fields
    // ===============================
    adminPermissions: [{
      type: String,
      enum: [
        "manage_companies",
        "manage_staff",
        "manage_settings",
        "view_reports",
        "manage_billing",
      ],
    }],

    // Account Management
    passwordChangedAt: Date,
    passwordResetToken: String,
    passwordResetExpires: Date,

    // Engineer password setup flow (invited users)
    mustSetPassword: {
      type: Boolean,
      default: false,
      index: true,
    },

    passwordSetupTokenHash: String,
    passwordSetupTokenExpiresAt: Date,
    passwordSetupTokenUsedAt: Date,

    // Login tracking
    lastLogin: Date,
    loginAttempts: {
      type: Number,
      default: 0,
    },

    // Lock account after failed attempts
    isLocked: {
      type: Boolean,
      default: false,
    },

    lockUntil: Date,

    // IP Address tracking for security
    registrationIP: String,
    lastLoginIP: String,
  },
  {
    timestamps: true,
  }
);

// Indexes for performance
userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ email: 1, role: 1 });
userSchema.index({ company: 1, role: 1 });
userSchema.index({ portal: 1, isActive: 1 });

// Pre-save middleware to set portal based on role
userSchema.pre("save", function() {
  const clientRoles = ["client_admin", "client_user", "user"];
  const spRoles = [
    "sp_admin",
    "sp_manager",
    "sp_engineer",
    "engineer",
    "boss",
    "companyAdmin",
    "mainAdmin",
  ];
  
  if (clientRoles.includes(this.role)) {
    this.portal = "client";
    this.companyModel = "ClientCompany";
  } else if (spRoles.includes(this.role)) {
    this.portal = "service_provider";
    this.companyModel = "ServiceProvider";
  }

});

const User = mongoose.model("User", userSchema);
export default User;

