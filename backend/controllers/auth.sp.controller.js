import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import ServiceProvider from "../models/serviceProvider.model.js";
import { generateToken } from "../utils/generateToken.js";
import { isAllowedSpecializationForCompanyType } from "../utils/companyTypeFilters.js";

const STRONG_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;
const STRONG_PASSWORD_MESSAGE =
  "Password must be at least 8 characters and include uppercase, lowercase, number, and special character (@$!%*?&).";

/**
 * SERVICE PROVIDER PORTAL AUTHENTICATION CONTROLLER
 * =================================================
 * Handles authentication for internal service provider staff
 * - SP admin creates staff accounts
 * - Staff login
 * - Staff management
 */

/* ===================== REGISTER COMPANY (Frontend Matching) ===================== */
export const registerCompany = async (req, res) => {
  try {
    const { companyName, email, password, role } = req.body;
    const roleMap = {
      admin: "sp_admin",
      boss: "sp_admin",
      sp_admin: "sp_admin",
      engineer: "sp_engineer",
      sp_engineer: "sp_engineer",
    };
    const selectedRole = roleMap[(role || "admin").toLowerCase()] || "sp_admin";

    // Validation
    if (!companyName || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide company name, email and password",
      });
    }

    if (!STRONG_PASSWORD_REGEX.test(password)) {
      return res.status(400).json({
        success: false,
        message: STRONG_PASSWORD_MESSAGE,
      });
    }

    // Check if company already exists
    const existingCompany = await ServiceProvider.findOne({
      email: email.toLowerCase(),
    });
    if (existingCompany) {
      return res.status(400).json({
        success: false,
        message: "A company with this email already exists",
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    // Create Service Provider (Company)
    const serviceProvider = await ServiceProvider.create({
      name: companyName,
      email: email.toLowerCase(),
      subscription: {
        status: "active",
        plan: "enterprise",
      },
    });

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create initial staff user based on selected role
    const staffUser = await User.create({
      name: companyName, // Use company name as admin name initially
      email: email.toLowerCase(),
      password: hashedPassword,
      role: selectedRole,
      portal: "service_provider",
      company: serviceProvider._id,
      companyModel: "ServiceProvider",
      adminPermissions:
        selectedRole === "sp_admin"
          ? [
              "manage_companies",
              "manage_staff",
              "manage_settings",
              "view_reports",
              "manage_billing",
            ]
          : [],
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: "Company registered successfully",
      serviceProvider: {
        id: serviceProvider._id,
        name: serviceProvider.name,
        email: serviceProvider.email,
      },
      user: {
        id: staffUser._id,
        name: staffUser.name,
        email: staffUser.email,
        role: staffUser.role,
      },
    });
  } catch (error) {
    console.error("Register Company Error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to register company",
    });
  }
};

/* ===================== INITIALIZE SERVICE PROVIDER ===================== */
export const initializeServiceProvider = async (req, res) => {
  try {
    // Check if service provider already exists
    const existingSP = await ServiceProvider.findOne();
    if (existingSP) {
      return res.status(400).json({
        message: "Service Provider already initialized",
      });
    }

    const { name, email, adminName, adminEmail, adminPassword } = req.body;

    // Validation
    if (!name || !email || !adminName || !adminEmail || !adminPassword) {
      return res.status(400).json({
        message: "Please provide all required fields",
      });
    }

    if (!STRONG_PASSWORD_REGEX.test(adminPassword)) {
      return res.status(400).json({
        message: STRONG_PASSWORD_MESSAGE,
      });
    }

    // Create Service Provider
    const serviceProvider = await ServiceProvider.create({
      name,
      email: email.toLowerCase(),
      subscription: {
        status: "active",
        plan: "enterprise",
      },
    });

    // Hash password
    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    // Create SP Admin
    const admin = await User.create({
      name: adminName,
      email: adminEmail.toLowerCase(),
      password: hashedPassword,
      role: "sp_admin",
      portal: "service_provider",
      company: serviceProvider._id,
      companyModel: "ServiceProvider",
      adminPermissions: [
        "manage_companies",
        "manage_staff",
        "manage_settings",
        "view_reports",
        "manage_billing",
      ],
      isActive: true,
    });

    res.status(201).json({
      message: "Service Provider initialized successfully",
      serviceProvider: {
        id: serviceProvider._id,
        name: serviceProvider.name,
        email: serviceProvider.email,
      },
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error("Initialize SP Error:", error);
    res.status(500).json({
      message: error.message || "Failed to initialize service provider",
    });
  }
};

/* ===================== SP STAFF LOGIN ===================== */
export const spLogin = async (req, res) => {
    try {
      const { email, password } = req.body;
  
      if (!email || !password) {
      return res.status(400).json({
        message: "Please provide email and password",
      });
    }

      const normalizedEmail = String(email).toLowerCase().trim();

      // Find user (do not hard-require portal; older records may miss it)
      const user = await User.findOne({
        email: normalizedEmail,
      }).populate("company", "name logo email settings branding companyType address");
  
      if (!user) {
        return res.status(401).json({
          message: "Invalid email or password",
        });
      }

      const allowedRoles = new Set([
        "sp_admin",
        "sp_manager",
        "sp_engineer",
        "engineer",
        "Engineer",
        "boss",
        "Boss",
        "companyAdmin",
        "mainAdmin",
        "admin",
        "Admin",
      ]);

      if (!allowedRoles.has(user.role)) {
        return res.status(401).json({
          message: "Invalid email or password",
        });
      }

      // Ensure portal is set for service provider staff
      if (!user.portal) {
        user.portal = "service_provider";
      }
      if (user.portal !== "service_provider") {
        return res.status(401).json({
          message: "Invalid email or password",
        });
      }
  
      // Check if user is active
      if (!user.isActive) {
        return res.status(403).json({
          message: "Your account has been deactivated. Please contact admin.",
        });
      }

      if (user.mustSetPassword) {
        return res.status(403).json({
          message: "Password setup required. Please check your email for the setup link.",
        });
      }

      if (!user.password) {
        return res.status(401).json({
          message: "Invalid email or password",
        });
      }
  
      // Verify password
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({
          message: "Invalid email or password",
        });
      }

    // Generate token
    generateToken(user._id, user.role, res);

      // Update last login
      user.lastLogin = new Date();
      await user.save();

    res.status(200).json({
      message: "Login successful",
      user: {
        id: user._id,
        name: user.name,
        honorific: user.honorific,
        email: user.email,
        role: user.role,
        portal: user.portal,
        company: user.company,
        companyName: user.company?.name || "",
        companyLogo: user.company?.logo || "",
        specialization: user.specialization,
        adminPermissions: user.adminPermissions,
      },
    });
  } catch (error) {
    console.error("SP Login Error:", error);
    res.status(500).json({
      message: error.message || "Login failed",
    });
  }
};

/* ===================== SP LOGOUT ===================== */
export const spLogout = async (req, res) => {
  try {
    res.clearCookie("jwt");
    res.status(200).json({
      message: "Logged out successfully",
    });
  } catch (error) {
    console.error("SP Logout Error:", error);
    res.status(500).json({
      message: "Logout failed",
    });
  }
};

/* ===================== SP AUTH CHECK ===================== */
export const spAuthCheck = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate("company", "name logo email settings branding companyType address")
      .select("-password");

    if (!user || user.portal !== "service_provider") {
      return res.status(401).json({
        message: "Not authorized",
      });
    }

    res.status(200).json({
      success: true,
      user: {
        ...user._doc,
        companyName: user.company?.name || "",
        companyLogo: user.company?.logo || "",
      },
    });
  } catch (error) {
    console.error("SP Auth Check Error:", error);
    res.status(500).json({
      message: "Authentication check failed",
    });
  }
};

/* ===================== ADD STAFF MEMBER (Admin/Manager) ===================== */
export const addStaffMember = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      role,
      specialization,
      password,
    } = req.body;
    const requester = req.user;

    const serviceProvider = requester?.company
      ? await ServiceProvider.findById(requester.company).select("companyType").lean()
      : null;
    const companyType = serviceProvider?.companyType || null;

    // Check permissions
    const allowedRoles = ["sp_admin", "sp_manager"];
    if (!allowedRoles.includes(requester.role)) {
      return res.status(403).json({
        message: "Only admins and managers can add staff members",
      });
    }

    // Managers can only add engineers
    if (requester.role === "sp_manager" && role !== "sp_engineer") {
      return res.status(403).json({
        message: "Managers can only add engineers",
      });
    }

    // Validation
    if (!name || !email || !role || !password) {
      return res.status(400).json({
        message: "Please provide name, email, role, and password",
      });
    }

    if (!STRONG_PASSWORD_REGEX.test(password)) {
      return res.status(400).json({
        message: STRONG_PASSWORD_MESSAGE,
      });
    }

    // Validate role
    const validRoles = ["sp_admin", "sp_manager", "sp_engineer"];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        message: "Invalid role",
      });
    }

    // Check if email already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        message: "An account with this email already exists",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create staff member
    const staffData = {
      name,
      email: email.toLowerCase(),
      phone,
      password: hashedPassword,
      role,
      portal: "service_provider",
      company: requester.company,
      companyModel: "ServiceProvider",
      isActive: true,
    };

    // Add specialization for engineers
    if (role === "sp_engineer" && specialization) {
      if (companyType && !isAllowedSpecializationForCompanyType(companyType, specialization)) {
        return res.status(400).json({
          message: `Specialization "${specialization}" is not allowed for this company type (${companyType}).`,
        });
      }
      staffData.specialization = specialization;
    }

    // Add permissions for admin
    if (role === "sp_admin") {
      staffData.adminPermissions = [
        "manage_companies",
        "manage_staff",
        "manage_settings",
        "view_reports",
        "manage_billing",
      ];
    }

    const staff = await User.create(staffData);

    // If created by manager, add to their managed engineers
    if (requester.role === "sp_manager") {
      await User.findByIdAndUpdate(requester._id, {
        $push: { managedEngineers: staff._id },
      });
    }

    res.status(201).json({
      message: "Staff member added successfully",
      staff: {
        id: staff._id,
        name: staff.name,
        email: staff.email,
        role: staff.role,
        specialization: staff.specialization,
      },
    });
  } catch (error) {
    console.error("Add Staff Error:", error);
    res.status(500).json({
      message: error.message || "Failed to add staff member",
    });
  }
};

/* ===================== GET ALL STAFF (Admin/Manager) ===================== */
export const getAllStaff = async (req, res) => {
  try {
    const requester = req.user;

    // Check permissions
    const allowedRoles = ["sp_admin", "sp_manager"];
    if (!allowedRoles.includes(requester.role)) {
      return res.status(403).json({
        message: "Access denied",
      });
    }

    let query = {
      company: requester.company,
      portal: "service_provider",
    };

    // Managers only see engineers they manage
    if (requester.role === "sp_manager") {
      query._id = { $in: requester.managedEngineers };
    }

    const staff = await User.find(query)
      .select("-password")
      .sort({ createdAt: -1 });

    res.status(200).json({
      staff,
    });
  } catch (error) {
    console.error("Get Staff Error:", error);
    res.status(500).json({
      message: "Failed to fetch staff members",
    });
  }
};

/* ===================== UPDATE STAFF STATUS (Admin Only) ===================== */
export const updateStaffStatus = async (req, res) => {
  try {
    const { staffId } = req.params;
    const { isActive } = req.body;
    const requester = req.user;

    // Only admin can update status
    if (requester.role !== "sp_admin") {
      return res.status(403).json({
        message: "Only admins can update staff status",
      });
    }

    const staff = await User.findOneAndUpdate(
      {
        _id: staffId,
        company: requester.company,
        portal: "service_provider",
      },
      { isActive },
      { new: true }
    ).select("-password");

    if (!staff) {
      return res.status(404).json({
        message: "Staff member not found",
      });
    }

    res.status(200).json({
      message: `Staff member ${isActive ? "activated" : "deactivated"} successfully`,
      staff,
    });
  } catch (error) {
    console.error("Update Staff Status Error:", error);
    res.status(500).json({
      message: "Failed to update staff status",
    });
  }
};

