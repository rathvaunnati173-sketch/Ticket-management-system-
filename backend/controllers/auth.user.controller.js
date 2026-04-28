import bcrypt from "bcryptjs";
import crypto from "crypto";
import User from "../models/user.model.js";
import ServiceProvider from "../models/serviceProvider.model.js";
import { generateToken } from "../utils/generateToken.js";
import { isAllowedSpecializationForCompanyType } from "../utils/companyTypeFilters.js";

/* ===================== SIGNUP ===================== */
export const  userSignup = async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Please fill all fields",
      });
    }

    // Name validation
    const normalizedName = String(name).trim();
    const nameRegex = /^[a-zA-Z\s'-]{2,50}$/;
    if (!nameRegex.test(normalizedName)) {
      return res.status(400).json({
        message: "Name must be 2-50 characters and contain only letters",
      });
    }

    // Email validation
    const normalizedEmail = String(email).toLowerCase().trim();
    const emailRegex =
      /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Please enter a valid email",
      });
    }

    // Phone validation (optional)
    const normalizedPhone = String(phone || "").trim();
    const phoneRegex = /^[0-9+\-\s()]{7,20}$/;
    if (normalizedPhone && !phoneRegex.test(normalizedPhone)) {
      return res.status(400).json({
        message: "Please enter a valid mobile number",
      });
    }

    // Password validation
    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        message:
          "Password must be 8+ chars, include uppercase, number & special character",
      });
    }

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(400).json({
        message: "User with this email already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      name: normalizedName,
      email: normalizedEmail,
      phone: normalizedPhone,
      password: hashedPassword,
      role: "user",
    });

    // ✅ CORRECT function call
    generateToken(newUser._id, newUser.role, res);

    res.status(201).json({
      message: "User created successfully",
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        portal: newUser.portal,
        company: newUser.company,
        companyModel: newUser.companyModel,
        serviceProvider: newUser.serviceProvider,
      },
    });
  } catch (error) {
    console.error("Signup Error:", error);
    res.status(500).json({
      message: "Internal server error",
    });
  }
};

/* ===================== LOGIN ===================== */
export const userLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Please fill all fields",
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase(),
    });

    if (!user) {
      return res.status(400).json({
        message: "Invalid email or password",
      });
    }

    if (user.mustSetPassword) {
      return res.status(403).json({
        message: "Password setup required. Please check your email for the setup link.",
      });
    }

    if (!user.password) {
      return res.status(400).json({
        message: "Invalid email or password",
      });
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(400).json({
        message: "Invalid email or password",
      });
    }

    generateToken(user._id, user.role, res);

    let companyName = "";
    let companyLogo = "";

    const serviceProviderId =
      user?.companyModel === "ServiceProvider" && user?.company
        ? user.company
        : user?.serviceProvider || null;

    if (serviceProviderId) {
      const serviceProvider = await ServiceProvider.findById(serviceProviderId)
        .select("name logo")
        .lean();
      companyName = serviceProvider?.name || "";
      companyLogo = serviceProvider?.logo || "";
    }

    // ✅ IMPORTANT FIX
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
        companyName,
        companyLogo,
        companyModel: user.companyModel,
        serviceProvider: user.serviceProvider,
      },
    });
  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({
      message: "Internal server error",
    });
  }
};


/* ===================== LOGOUT ===================== */
export const userLogout = async (req, res) => {
  try {
    res.clearCookie("jwt");
    res.status(200).json({
      message: "Logged out successfully",
    });
  } catch (error) {
    console.error("Logout Error:", error);
    res.status(500).json({
      message: "Internal server error",
    });
  }
};

/* ===================== AUTH CHECK ===================== */
export const authCheck = async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
};

const COMPANY_SECRET_CODE = process.env.COMPANY_ADMIN_SECRET_CODE || "COMPANY2026";
const STRONG_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;
const STRONG_PASSWORD_MESSAGE =
  "Password must be at least 8 characters and include uppercase, lowercase, number, and special character (@$!%*?&).";

/* ===================== UPDATE PROFILE ===================== */
export const updateUserProfile = async (req, res) => {
  try {
    const { name, phone, honorific, specialization } = req.body;

    const existingUser = await User.findById(req.user.userId).select("role company companyModel").lean();
    if (!existingUser) {
      return res.status(404).json({ message: "User not found" });
    }

    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: "Name is required" });
    }

    const normalizedName = String(name).trim();
    const nameRegex = /^[a-zA-Z\s'-]{2,50}$/;
    if (!nameRegex.test(normalizedName)) {
      return res.status(400).json({
        message: "Name must be 2-50 characters and contain only letters, spaces, hyphens and apostrophes",
      });
    }

    const normalizedPhone = String(phone || "").trim();
    const phoneRegex = /^[0-9+\-\s()]{7,20}$/;
    if (normalizedPhone && !phoneRegex.test(normalizedPhone)) {
      return res.status(400).json({ message: "Please enter a valid phone number" });
    }

    const normalizedHonorific = String(honorific || "").trim();
    const allowedHonorifics = new Set(["Mr.", "Miss.", "Mrs.", "Mx."]);
    if (normalizedHonorific && !allowedHonorifics.has(normalizedHonorific)) {
      return res.status(400).json({ message: "Invalid honorific" });
    }

    const normalizedRole = String(existingUser.role || "").toLowerCase();
    const isEngineer = ["sp_engineer", "engineer"].includes(normalizedRole);

    const normalizedSpecialization = String(specialization || "").trim();
    if (normalizedSpecialization && !isEngineer) {
      return res.status(400).json({ message: "Specialization can only be updated for engineers" });
    }

    if (normalizedSpecialization && isEngineer) {
      const allowedSpecializations = new Set([
        "General Support",
        "Hardware",
        "Software",
        "Network",
        "Database",
        "Security",
        "Infrastructure",
        "Electrical",
        "HVAC",
        "Plumbing",
        "Desktop Hardware",
        "Laptop Repair",
        "Printer / Scanner",
        "Peripheral Device",
        "Hardware Installation",
        "Desktop Hardware Engineer",
        "Laptop Repair Engineer",
        "Printer / Scanner Engineer",
        "Peripheral Device Engineer",
        "Hardware Installation Engineer",
        "Electrical Maintenance Technician",
        "AC / HVAC Technician",
        "Plumbing Technician",
        "Carpenter / Door Maintenance Technician",
        "Facility Maintenance Technician",
      ]);

      if (!allowedSpecializations.has(normalizedSpecialization)) {
        return res.status(400).json({ message: "Invalid specialization" });
      }

      if (String(existingUser.companyModel || "") === "ServiceProvider" && existingUser.company) {
        const serviceProvider = await ServiceProvider.findById(existingUser.company)
          .select("companyType")
          .lean();
        const companyType = serviceProvider?.companyType || null;
        if (companyType && !isAllowedSpecializationForCompanyType(companyType, normalizedSpecialization)) {
          return res.status(400).json({
            message: `Specialization "${normalizedSpecialization}" is not allowed for this company type (${companyType}).`,
          });
        }
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user.userId,
      {
        name: normalizedName,
        phone: normalizedPhone,
        ...(normalizedHonorific ? { honorific: normalizedHonorific } : {}),
        ...(normalizedSpecialization ? { specialization: normalizedSpecialization } : {}),
      },
      { new: true, runValidators: true }
    ).select("-password");

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({ message: "Profile updated successfully", user: updatedUser });
  } catch (error) {
    console.error("Update Profile Error:", error);
    return res.status(500).json({ message: error.message || "Internal server error" });
  }
};

/* ===================== COMPANY ADMIN SIGNUP ===================== */
export const companyAdminSignup = async (req, res) => {
  try {
    const { companyName, adminName, email, password, secretCode } = req.body;

    if (!companyName || !adminName || !email || !password || !secretCode) {
      return res.status(400).json({ message: "Please fill all fields" });
    }

    if (String(secretCode).trim() !== COMPANY_SECRET_CODE) {
      return res.status(400).json({ message: "Invalid secret code" });
    }

    if (!STRONG_PASSWORD_REGEX.test(password)) {
      return res.status(400).json({ message: STRONG_PASSWORD_MESSAGE });
    }

    const existingUser = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (existingUser) {
      return res.status(409).json({ message: "User with this email already exists" });
    }

    const normalizedCompanyEmail = `${String(companyName)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "") || "company"}-${Date.now()}@company.local`;

    const company = await ServiceProvider.create({
      name: String(companyName).trim(),
      email: normalizedCompanyEmail,
    });

    const hashedPassword = await bcrypt.hash(password, 10);

    const newCompanyAdmin = await User.create({
      name: String(adminName).trim(),
      email: String(email).toLowerCase().trim(),
      password: hashedPassword,
      role: "companyAdmin",
      portal: "service_provider",
      company: company._id,
      companyModel: "ServiceProvider",
      isVerified: true,
      isActive: true,
    });

    return res.status(201).json({
      message: "Company admin created successfully",
      user: {
        id: newCompanyAdmin._id,
        name: newCompanyAdmin.name,
        email: newCompanyAdmin.email,
        role: newCompanyAdmin.role,
        companyId: newCompanyAdmin.company,
      },
    });
  } catch (error) {
    console.error("Company Admin Signup Error:", error);
    return res.status(500).json({ message: error.message || "Internal server error" });
  }
};

/* ===================== ENGINEER PASSWORD SETUP ===================== */
export const validateEngineerPasswordSetupToken = async (req, res) => {
  try {
    const token = String(req.query.token || "").trim();
    if (!token) {
      return res.status(400).json({ success: false, message: "Token is required" });
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    const engineer = await User.findOne({
      passwordSetupTokenHash: tokenHash,
      passwordSetupTokenExpiresAt: { $gt: new Date() },
      passwordSetupTokenUsedAt: { $exists: false },
      mustSetPassword: true,
      role: { $in: ["engineer", "Engineer", "sp_engineer"] },
    }).select("_id email");

    if (!engineer) {
      return res.status(400).json({ success: false, message: "Invalid or expired token" });
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("Validate Engineer Password Setup Token Error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const engineerSetPassword = async (req, res) => {
  try {
    const { token, password, confirmPassword } = req.body || {};

    const normalizedToken = String(token || "").trim();
    if (!normalizedToken) {
      return res.status(400).json({ success: false, message: "Token is required" });
    }

    if (!password || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Password and confirm password are required",
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: "Passwords do not match" });
    }

    if (!STRONG_PASSWORD_REGEX.test(password)) {
      return res.status(400).json({ success: false, message: STRONG_PASSWORD_MESSAGE });
    }

    const tokenHash = crypto.createHash("sha256").update(normalizedToken).digest("hex");

    const engineer = await User.findOne({
      passwordSetupTokenHash: tokenHash,
      passwordSetupTokenExpiresAt: { $gt: new Date() },
      mustSetPassword: true,
      role: { $in: ["engineer", "Engineer", "sp_engineer"] },
    });

    if (!engineer || engineer.passwordSetupTokenUsedAt) {
      return res.status(400).json({ success: false, message: "Invalid or expired token" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    engineer.password = hashedPassword;
    engineer.mustSetPassword = false;
    engineer.passwordSetupTokenUsedAt = new Date();
    engineer.passwordSetupTokenHash = undefined;
    engineer.passwordSetupTokenExpiresAt = undefined;

    await engineer.save();

    return res.status(200).json({ success: true, message: "Password set successfully. You can now log in." });
  } catch (error) {
    console.error("Engineer Set Password Error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/* ===================== COMPANY ADMIN PASSWORD SETUP ===================== */
export const validateCompanyAdminPasswordSetupToken = async (req, res) => {
  try {
    const token = String(req.query.token || "").trim();
    if (!token) {
      return res.status(400).json({ success: false, message: "Token is required" });
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    const admin = await User.findOne({
      passwordSetupTokenHash: tokenHash,
      passwordSetupTokenExpiresAt: { $gt: new Date() },
      passwordSetupTokenUsedAt: { $exists: false },
      mustSetPassword: true,
      role: "companyAdmin",
    }).select("_id email");

    if (!admin) {
      return res.status(400).json({ success: false, message: "Invalid or expired token" });
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("Validate Company Admin Password Setup Token Error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const companyAdminSetPassword = async (req, res) => {
  try {
    const { token, password, confirmPassword } = req.body || {};

    const normalizedToken = String(token || "").trim();
    if (!normalizedToken) {
      return res.status(400).json({ success: false, message: "Token is required" });
    }

    if (!password || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Password and confirm password are required",
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: "Passwords do not match" });
    }

    if (!STRONG_PASSWORD_REGEX.test(password)) {
      return res.status(400).json({ success: false, message: STRONG_PASSWORD_MESSAGE });
    }

    const tokenHash = crypto.createHash("sha256").update(normalizedToken).digest("hex");

    const admin = await User.findOne({
      passwordSetupTokenHash: tokenHash,
      passwordSetupTokenExpiresAt: { $gt: new Date() },
      mustSetPassword: true,
      role: "companyAdmin",
    });

    if (!admin || admin.passwordSetupTokenUsedAt) {
      return res.status(400).json({ success: false, message: "Invalid or expired token" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    admin.password = hashedPassword;
    admin.mustSetPassword = false;
    admin.passwordSetupTokenUsedAt = new Date();
    admin.passwordSetupTokenHash = undefined;
    admin.passwordSetupTokenExpiresAt = undefined;

    await admin.save();

    return res
      .status(200)
      .json({ success: true, message: "Password set successfully. You can now log in." });
  } catch (error) {
    console.error("Company Admin Set Password Error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};
