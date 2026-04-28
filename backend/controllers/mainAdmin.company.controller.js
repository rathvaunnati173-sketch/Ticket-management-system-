import crypto from "crypto";
import User from "../models/user.model.js";
import ServiceProvider from "../models/serviceProvider.model.js";
import { deleteFile, generateCompanyLogoPublicUrl } from "../middleware/fileUpload.js";
import { isEmailConfigured, sendEmail } from "../utils/sendEmail.js";

const normalize = (value) => String(value || "").trim();
const normalizeEmail = (value) => normalize(value).toLowerCase();

const escapeRegex = (value) => String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getSetupTokenExpiry = () => {
  const ttlMinutes = Number(
    process.env.COMPANY_ADMIN_PASSWORD_SETUP_TOKEN_TTL_MINUTES ||
      process.env.ENGINEER_PASSWORD_SETUP_TOKEN_TTL_MINUTES ||
      60
  );
  return new Date(Date.now() + Math.max(5, ttlMinutes) * 60 * 1000);
};

const isValidObjectId = (value) => /^[0-9a-fA-F]{24}$/.test(String(value || ""));

const tryDeleteExistingCompanyLogo = async (logoUrl) => {
  const normalized = String(logoUrl || "").trim();
  if (!normalized.startsWith("/uploads/company-logos/")) return;

  const filename = normalized.replace("/uploads/company-logos/", "").split("?")[0].trim();
  if (!filename) return;

  const filePath = `uploads/company-logos/${filename}`;
  try {
    await deleteFile(filePath);
  } catch {
    // ignore missing file / permission errors
  }
};

export const registerCompanyByMainAdmin = async (req, res) => {
  try {
    const {
      companyName,
      companyType,
      companyEmail,
      companyPhone,
      companyLogo,
      companyLogoUrl,
      companyAdminName,
      companyAdminEmail,
    } = req.body || {};

    const normalizedCompanyName = normalize(companyName);
    const normalizedCompanyType = normalize(companyType);
    const normalizedCompanyEmail = normalizeEmail(companyEmail);
    const normalizedCompanyPhone = normalize(companyPhone);
    const normalizedCompanyLogoUrl = normalize(companyLogoUrl || companyLogo);
    const normalizedAdminName = normalize(companyAdminName);
    const normalizedAdminEmail = normalizeEmail(companyAdminEmail);

    if (!normalizedCompanyName || !normalizedCompanyType || !normalizedAdminName || !normalizedAdminEmail) {
      return res.status(400).json({
        success: false,
        message:
          "Company Name, Company Type, Company Admin Name, and Company Admin Email are required",
      });
    }

    if (process.env.NODE_ENV === "production" && !isEmailConfigured()) {
      return res.status(500).json({
        success: false,
        message: "Email (SMTP) is not configured. Unable to send password setup link.",
      });
    }

    const validCompanyTypes = new Set([
      "Hardware",
      "Maintenance / Facility Support",
      "Software",
      "General Support",
      "Other",
    ]);
    if (!validCompanyTypes.has(normalizedCompanyType)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Company Type. Valid options: ${Array.from(validCompanyTypes).join(", ")}`,
      });
    }

    const existingUser = await User.findOne({ email: normalizedAdminEmail }).select("_id role email");
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message:
          process.env.NODE_ENV !== "production"
            ? `This email is already used by an existing account (role: ${existingUser.role || "unknown"}). Use a different email.`
            : "This email is already used by an existing account. Use a different email.",
      });
    }

    const existingCompanyByName = await ServiceProvider.findOne({
      name: { $regex: new RegExp(`^${escapeRegex(normalizedCompanyName)}$`, "i") },
    }).select("_id name email");
    if (existingCompanyByName) {
      return res.status(409).json({
        success: false,
        message: "A company with this name already exists",
      });
    }

    if (normalizedCompanyEmail) {
      const existingCompanyByEmail = await ServiceProvider.findOne({ email: normalizedCompanyEmail }).select(
        "_id email"
      );
      if (existingCompanyByEmail) {
        return res.status(409).json({
          success: false,
          message: "A company with this email already exists",
        });
      }
    }

    const serviceProviderEmail =
      normalizedCompanyEmail ||
      `${normalizedCompanyName.toLowerCase().replace(/[^a-z0-9]/g, "") || "company"}-${Date.now()}@company.local`;

    const uploadedLogoUrl = req.file?.filename
      ? generateCompanyLogoPublicUrl(req.file.filename)
      : "";
    const finalLogoUrl = uploadedLogoUrl || normalizedCompanyLogoUrl;

    const company = await ServiceProvider.create({
      name: normalizedCompanyName,
      companyType: normalizedCompanyType,
      email: serviceProviderEmail,
      phone: normalizedCompanyPhone || undefined,
      ...(finalLogoUrl ? { logo: finalLogoUrl } : {}),
      isDefault: (await ServiceProvider.exists({ isDefault: true })) ? false : true,
      subscription: {
        status: "active",
        plan: "enterprise",
      },
    });

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = getSetupTokenExpiry();

    const companyAdmin = await User.create({
      name: normalizedAdminName,
      email: normalizedAdminEmail,
      password: null,
      role: "companyAdmin",
      portal: "service_provider",
      company: company._id,
      companyModel: "ServiceProvider",
      isActive: true,
      isVerified: true,
      mustSetPassword: true,
      passwordSetupTokenHash: tokenHash,
      passwordSetupTokenExpiresAt: expiresAt,
    });

    const frontendBaseUrl = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");
    const setupLink = `${frontendBaseUrl}/company/set-password?token=${rawToken}`;
    const shouldExposeSetupLink = process.env.NODE_ENV !== "production";

    const sendSetupEmail = async () => {
      await sendEmail({
        to: companyAdmin.email,
        subject: "Company Admin Account Setup",
        text: `Hello ${companyAdmin.name},\n\nA Company Admin account has been created for "${company.name}" (${company.companyType}).\n\nPlease set your password using the link below:\n${setupLink}\n\nThis link will expire for security reasons.\n`,
        html: `
          <p>Hello ${companyAdmin.name},</p>
          <p>A Company Admin account has been created for "<strong>${company.name}</strong>" (${company.companyType}).</p>
          <p>Please set your password using the link below:</p>
          <p><a href="${setupLink}">${setupLink}</a></p>
          <p>This link will expire for security reasons.</p>
        `,
      });
    };

    let emailSent = false;
    let emailDebug = null;
    try {
      await sendSetupEmail();
      emailSent = true;
    } catch (emailError) {
      console.error("Company admin password setup email error:", {
        message: emailError?.message,
        code: emailError?.code,
        responseCode: emailError?.responseCode,
        command: emailError?.command,
        response: emailError?.response,
      });
      if (process.env.NODE_ENV !== "production") {
        emailDebug = {
          message: emailError?.message,
          code: emailError?.code,
          responseCode: emailError?.responseCode,
        };
      }
      if (process.env.NODE_ENV === "production") {
        await User.findByIdAndDelete(companyAdmin._id);
        await ServiceProvider.findByIdAndDelete(company._id);
        return res.status(500).json({
          success: false,
          message: "Company created but failed to send password setup email. Please try again.",
        });
      }
    }

    return res.status(201).json({
      success: true,
      message: emailSent
        ? "Company registered successfully. Password setup email sent to the Company Admin."
        : "Company registered successfully. Unable to send email; share the setup link with the Company Admin.",
      company: {
        id: company._id,
        name: company.name,
        companyType: company.companyType,
        logo: company.logo || "",
      },
      companyAdmin: {
        id: companyAdmin._id,
        name: companyAdmin.name,
        email: companyAdmin.email,
        role: companyAdmin.role,
        companyId: companyAdmin.company,
      },
      ...(shouldExposeSetupLink
        ? { setupLink, ...(emailDebug ? { emailError: emailDebug } : {}) }
        : emailSent
          ? {}
          : { setupLink, ...(emailDebug ? { emailError: emailDebug } : {}) }),
    });
  } catch (error) {
    console.error("Register Company By Main Admin Error:", error);
    if (req.file?.path) {
      try {
        await deleteFile(req.file.path);
      } catch {
        // ignore cleanup errors
      }
    }
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const updateCompanyLogoByMainAdmin = async (req, res) => {
  try {
    const { companyId } = req.params;
    const { companyLogoUrl } = req.body || {};

    if (!isValidObjectId(companyId)) {
      if (req.file?.path) {
        try {
          await deleteFile(req.file.path);
        } catch {
          // ignore cleanup errors
        }
      }
      return res.status(400).json({ success: false, message: "Invalid companyId" });
    }

    const company = await ServiceProvider.findById(companyId);
    if (!company) {
      if (req.file?.path) {
        try {
          await deleteFile(req.file.path);
        } catch {
          // ignore cleanup errors
        }
      }
      return res.status(404).json({ success: false, message: "Company not found" });
    }

    const uploadedLogoUrl = req.file?.filename
      ? generateCompanyLogoPublicUrl(req.file.filename)
      : "";
    const normalizedUrl = String(companyLogoUrl || "").trim();
    const nextLogoUrl = uploadedLogoUrl || normalizedUrl;

    if (!nextLogoUrl) {
      if (req.file?.path) {
        try {
          await deleteFile(req.file.path);
        } catch {
          // ignore cleanup errors
        }
      }
      return res.status(400).json({
        success: false,
        message: "Provide a logo file upload or companyLogoUrl",
      });
    }

    if (company.logo && company.logo !== nextLogoUrl && uploadedLogoUrl) {
      await tryDeleteExistingCompanyLogo(company.logo);
    }

    company.logo = nextLogoUrl;
    await company.save();

    return res.status(200).json({
      success: true,
      message: "Company logo updated",
      company: {
        id: company._id,
        name: company.name,
        logo: company.logo || "",
      },
    });
  } catch (error) {
    console.error("Update Company Logo Error:", error);
    if (req.file?.path) {
      try {
        await deleteFile(req.file.path);
      } catch {
        // ignore cleanup errors
      }
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const resendCompanyAdminSetupLink = async (req, res) => {
  try {
    const { companyAdminEmail } = req.body || {};
    const normalizedAdminEmail = normalizeEmail(companyAdminEmail);

    if (!normalizedAdminEmail) {
      return res.status(400).json({ success: false, message: "Company Admin Email is required" });
    }

    if (process.env.NODE_ENV === "production" && !isEmailConfigured()) {
      return res.status(500).json({
        success: false,
        message: "Email (SMTP) is not configured. Unable to send password setup link.",
      });
    }

    const companyAdmin = await User.findOne({
      email: normalizedAdminEmail,
      role: "companyAdmin",
    });

    if (!companyAdmin) {
      return res.status(404).json({ success: false, message: "Company Admin not found" });
    }

    const company = await ServiceProvider.findById(companyAdmin.company).select("_id name companyType");
    if (!company) {
      return res.status(404).json({ success: false, message: "Company record not found for this admin" });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = getSetupTokenExpiry();

    companyAdmin.password = null;
    companyAdmin.mustSetPassword = true;
    companyAdmin.passwordSetupTokenHash = tokenHash;
    companyAdmin.passwordSetupTokenExpiresAt = expiresAt;
    companyAdmin.passwordSetupTokenUsedAt = undefined;

    await companyAdmin.save();

    const frontendBaseUrl = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");
    const setupLink = `${frontendBaseUrl}/company/set-password?token=${rawToken}`;

    const sendSetupEmail = async () => {
      await sendEmail({
        to: companyAdmin.email,
        subject: "Company Admin Password Reset",
        text: `Hello ${companyAdmin.name},\n\nYour Company Admin password reset was requested for "${company.name}" (${company.companyType}).\n\nPlease set your password using the link below:\n${setupLink}\n\nThis link will expire for security reasons.\n`,
        html: `
          <p>Hello ${companyAdmin.name},</p>
          <p>Your Company Admin password reset was requested for "<strong>${company.name}</strong>" (${company.companyType}).</p>
          <p>Please set your password using the link below:</p>
          <p><a href="${setupLink}">${setupLink}</a></p>
          <p>This link will expire for security reasons.</p>
        `,
      });
    };

    let emailSent = false;
    let emailDebug = null;

    try {
      await sendSetupEmail();
      emailSent = true;
    } catch (emailError) {
      console.error("Resend company admin password setup email error:", {
        message: emailError?.message,
        code: emailError?.code,
        responseCode: emailError?.responseCode,
        command: emailError?.command,
        response: emailError?.response,
      });
      if (process.env.NODE_ENV !== "production") {
        emailDebug = {
          message: emailError?.message,
          code: emailError?.code,
          responseCode: emailError?.responseCode,
        };
      }
      if (process.env.NODE_ENV === "production") {
        return res.status(500).json({
          success: false,
          message: "Failed to send password setup email. Please try again.",
        });
      }
    }

    return res.status(200).json({
      success: true,
      message: emailSent
        ? "Password setup link sent successfully."
        : "Unable to send email; share the setup link with the Company Admin.",
      setupLink,
      ...(emailDebug ? { emailError: emailDebug } : {}),
    });
  } catch (error) {
    console.error("Resend Company Admin Setup Link Error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};
