import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import ClientCompany from "../models/clientCompany.model.js";
import ServiceProvider from "../models/serviceProvider.model.js";
import { generateToken } from "../utils/generateToken.js";

const STRONG_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;
const STRONG_PASSWORD_MESSAGE =
  "Password must be at least 8 characters and include uppercase, lowercase, number, and special character (@$!%*?&).";

/**
 * CLIENT PORTAL AUTHENTICATION CONTROLLER
 * ========================================
 * Handles authentication for external client companies
 * - Company self-registration
 * - Client user login
 * - Client admin user management
 */

/* ===================== COMPANY REGISTRATION ===================== */
export const registerCompany = async (req, res) => {
  try {
    // Support both old format (companyName, companyEmail) and new format (name, email)
    const {
      companyName,
      companyEmail,
      adminName,
      adminEmail,
      name,
      email,
      password,
    } = req.body;

    // Use new format if provided, otherwise fall back to old format
    const finalCompanyName = name || companyName;
    const finalCompanyEmail = email || companyEmail;
    const finalAdminName = name || adminName;
    const finalAdminEmail = email || adminEmail;

    // Validation
    if (!finalCompanyName || !finalCompanyEmail || !password) {
      return res.status(400).json({
        message: "Please provide name, email and password",
      });
    }

    if (!STRONG_PASSWORD_REGEX.test(password)) {
      return res.status(400).json({
        message: STRONG_PASSWORD_MESSAGE,
      });
    }

    // Get the default service provider (first one, or create if none exists)
    let serviceProvider = await ServiceProvider.findOne();
    if (!serviceProvider) {
      // Create default service provider if none exists
      serviceProvider = await ServiceProvider.create({
        name: "Default Service Provider",
        email: "admin@serviceprovider.com",
      });
    }

    // Check if company email already exists
    const existingCompany = await ClientCompany.findOne({
      email: finalCompanyEmail.toLowerCase(),
    });
    if (existingCompany) {
      return res.status(400).json({
        message: "A company with this email already exists",
      });
    }

    // Check if admin email already exists
    const existingUser = await User.findOne({
      email: finalAdminEmail.toLowerCase(),
    });
    if (existingUser) {
      return res.status(400).json({
        message: "An account with this email already exists",
      });
    }

    // Create the company (pending approval)
    const company = await ClientCompany.create({
      name: finalCompanyName,
      email: finalCompanyEmail.toLowerCase(),
      serviceProvider: serviceProvider._id,
      status: "pending",
    });

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create the admin user
    const adminUser = await User.create({
      name: finalAdminName,
      email: finalAdminEmail.toLowerCase(),
      password: hashedPassword,
      role: "client_admin",
      portal: "client",
      company: company._id,
      companyModel: "ClientCompany",
      isActive: true,
    });

    res.status(201).json({
      message: "Company registered successfully! Pending approval from service provider.",
      company: {
        id: company._id,
        name: company.name,
        email: company.email,
        status: company.status,
      },
      admin: {
        id: adminUser._id,
        name: adminUser.name,
        email: adminUser.email,
        role: adminUser.role,
      },
    });
  } catch (error) {
    console.error("Company Registration Error:", error);

    // Handle MongoDB duplicate key error (E11000)
    if (error.code === 11000) {
      const field = Object.keys(error.keyValue || {})[0];
      const value = error.keyValue?.[field];

      if (field === "email") {
        return res.status(400).json({
          message: "An account with this email already exists",
        });
      }

      return res.status(400).json({
        message: `A record with this ${field} (${value}) already exists`,
      });
    }

    // Handle validation errors
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        message: "Validation Error",
        errors: messages,
      });
    }

    // Handle cast errors (invalid ObjectId, etc.)
    if (error.name === "CastError") {
      return res.status(400).json({
        message: `Invalid ${error.path}: ${error.value}`,
      });
    }

    // Generic server error - don't expose internal details
    res.status(500).json({
      message: "Failed to register company. Please try again later.",
    });
  }
};

/* ===================== CLIENT LOGIN ===================== */
export const clientLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Please provide email and password",
      });
    }

    // Find user
    const user = await User.findOne({
      email: email.toLowerCase(),
      portal: "client",
    }).populate("company", "name email status");

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(403).json({
        message: "Your account has been deactivated. Please contact support.",
      });
    }

    // Check if company is active
    if (user.company.status !== "active") {
      return res.status(403).json({
        message: `Your company account is ${user.company.status}. Please contact support.`,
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
        email: user.email,
        role: user.role,
        portal: user.portal,
        company: user.company,
        department: user.department,
        jobTitle: user.jobTitle,
      },
    });
  } catch (error) {
    console.error("Client Login Error:", error);
    res.status(500).json({
      message: error.message || "Login failed",
    });
  }
};

/* ===================== CLIENT LOGOUT ===================== */
export const clientLogout = async (req, res) => {
  try {
    res.clearCookie("jwt");
    res.status(200).json({
      message: "Logged out successfully",
    });
  } catch (error) {
    console.error("Client Logout Error:", error);
    res.status(500).json({
      message: "Logout failed",
    });
  }
};

/* ===================== CLIENT AUTH CHECK ===================== */
export const clientAuthCheck = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate("company", "name email status industry")
      .select("-password");

    if (!user || user.portal !== "client") {
      return res.status(401).json({
        message: "Not authorized",
      });
    }

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("Client Auth Check Error:", error);
    res.status(500).json({
      message: "Authentication check failed",
    });
  }
};

/* ===================== ADD COMPANY EMPLOYEE (Admin Only) ===================== */
export const addEmployee = async (req, res) => {
  try {
    const { name, email, phone, department, jobTitle, password } = req.body;
    const adminUser = req.user;

    // Check if requester is admin
    if (adminUser.role !== "client_admin") {
      return res.status(403).json({
        message: "Only company admins can add employees",
      });
    }

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Please provide name, email, and password",
      });
    }

    if (!STRONG_PASSWORD_REGEX.test(password)) {
      return res.status(400).json({
        message: STRONG_PASSWORD_MESSAGE,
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

    // Create employee
    const employee = await User.create({
      name,
      email: email.toLowerCase(),
      phone,
      password: hashedPassword,
      role: "client_user",
      portal: "client",
      company: adminUser.company,
      companyModel: "ClientCompany",
      department,
      jobTitle,
      isActive: true,
    });

    res.status(201).json({
      message: "Employee added successfully",
      employee: {
        id: employee._id,
        name: employee.name,
        email: employee.email,
        role: employee.role,
        department: employee.department,
        jobTitle: employee.jobTitle,
      },
    });
  } catch (error) {
    console.error("Add Employee Error:", error);
    res.status(500).json({
      message: error.message || "Failed to add employee",
    });
  }
};

/* ===================== GET COMPANY EMPLOYEES (Admin Only) ===================== */
export const getCompanyEmployees = async (req, res) => {
  try {
    const adminUser = req.user;

    // Check if requester is admin
    if (adminUser.role !== "client_admin") {
      return res.status(403).json({
        message: "Only company admins can view employees",
      });
    }

    const employees = await User.find({
      company: adminUser.company,
      portal: "client",
    }).select("-password");

    res.status(200).json({
      employees,
    });
  } catch (error) {
    console.error("Get Employees Error:", error);
    res.status(500).json({
      message: "Failed to fetch employees",
    });
  }
};
