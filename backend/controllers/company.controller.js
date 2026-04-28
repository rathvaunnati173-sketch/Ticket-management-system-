import crypto from "crypto";
import User from "../models/user.model.js";
import ServiceProvider from "../models/serviceProvider.model.js";
import { isEmailConfigured, sendEmail } from "../utils/sendEmail.js";
import { isAllowedSpecializationForCompanyType } from "../utils/companyTypeFilters.js";

const isEngineerRole = (role) => ["engineer", "Engineer", "sp_engineer"].includes(role);

export const addEngineerByCompanyAdmin = async (req, res) => {
  try {
    const { name, email, phone, specialization } = req.body;

    const normalizedName = String(name || "").trim();
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const normalizedPhone = String(phone || "").trim();
    const normalizedSpecialization = String(specialization || "").trim();

    if (!normalizedName || !normalizedEmail || !normalizedSpecialization) {
      return res.status(400).json({
        success: false,
        message: "Name, email, and specialization are required",
      });
    }

    const phoneRegex = /^[0-9+\-\s()]{7,20}$/;
    if (normalizedPhone && !phoneRegex.test(normalizedPhone)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid phone number",
      });
    }

    const serviceProviderId = req.user?.companyModel === "ServiceProvider" ? req.user.company : null;
    const serviceProvider = serviceProviderId
      ? await ServiceProvider.findById(serviceProviderId).select("companyType").lean()
      : null;
    const companyType = serviceProvider?.companyType || null;

    if (companyType && !isAllowedSpecializationForCompanyType(companyType, normalizedSpecialization)) {
      return res.status(400).json({
        success: false,
        message: `Specialization "${normalizedSpecialization}" is not allowed for this company type (${companyType}).`,
      });
    }

    if (process.env.NODE_ENV === "production" && !isEmailConfigured()) {
      return res.status(500).json({
        success: false,
        message: "Email (SMTP) is not configured. Unable to send password setup link.",
      });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");

    const ttlMinutes = Number(process.env.ENGINEER_PASSWORD_SETUP_TOKEN_TTL_MINUTES || 60);
    const expiresAt = new Date(Date.now() + Math.max(5, ttlMinutes) * 60 * 1000);

    const frontendBaseUrl = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");
    const setupLink = `${frontendBaseUrl}/engineer/set-password?token=${rawToken}`;

    const sendSetupEmail = async (toEmail) => {
      await sendEmail({
        to: toEmail,
        subject: "Engineer Account Setup",
        text: `Hello,\n\nYou have been invited as an Engineer in the ServiceDesk Management System.\n\nPlease set your password using the link below:\n${setupLink}\n\nThis link will expire for security reasons.\n`,
        html: `
          <p>Hello,</p>
          <p>You have been invited as an Engineer in the ServiceDesk Management System.</p>
          <p>Please set your password using the link below:</p>
          <p><a href="${setupLink}">${setupLink}</a></p>
          <p>This link will expire for security reasons.</p>
        `,
      });
    };

    const existingUser = await User.findOne({ email: normalizedEmail });
    let engineer = null;
    let wasReactivated = false;
    let wasInviteResent = false;

    if (existingUser) {
      const sameCompany = String(existingUser.company || "") === String(req.user.company || "");

      if (isEngineerRole(existingUser.role) && existingUser.isActive === false && sameCompany) {
        existingUser.name = normalizedName;
        if (normalizedPhone) existingUser.phone = normalizedPhone;
        existingUser.specialization = normalizedSpecialization;
        existingUser.portal = "service_provider";
        existingUser.company = req.user.company;
        existingUser.companyModel = "ServiceProvider";
        existingUser.isActive = true;
        existingUser.isVerified = true;
        existingUser.mustSetPassword = true;
        existingUser.password = null;
        existingUser.passwordSetupTokenHash = tokenHash;
        existingUser.passwordSetupTokenExpiresAt = expiresAt;
        existingUser.passwordSetupTokenUsedAt = undefined;
        if (existingUser.engineerStats) {
          existingUser.engineerStats.isAvailable = false;
        }

        engineer = await existingUser.save();
        wasReactivated = true;
      } else if (isEngineerRole(existingUser.role) && sameCompany && existingUser.isActive !== false) {
        // Engineer already exists for this company. If they haven't set a password yet,
        // rotate the setup token and resend the invite.
        if (existingUser.mustSetPassword || !existingUser.password) {
          existingUser.name = normalizedName;
          if (normalizedPhone) existingUser.phone = normalizedPhone;
          existingUser.specialization = normalizedSpecialization;
          existingUser.mustSetPassword = true;
          existingUser.password = null;
          existingUser.passwordSetupTokenHash = tokenHash;
          existingUser.passwordSetupTokenExpiresAt = expiresAt;
          existingUser.passwordSetupTokenUsedAt = undefined;
          if (existingUser.engineerStats) {
            existingUser.engineerStats.isAvailable = false;
          }

          engineer = await existingUser.save();
          wasInviteResent = true;
        } else {
          return res.status(400).json({
            success: false,
            message: "Engineer with this email already exists",
          });
        }
      } else if (isEngineerRole(existingUser.role) && !sameCompany) {
        return res.status(400).json({
          success: false,
          message: "Engineer with this email already exists in another company",
        });
      } else {
        return res.status(409).json({
          success: false,
          message:
            process.env.NODE_ENV !== "production"
              ? `This email is already used by an existing account (role: ${existingUser.role || "unknown"}). Use a different email.`
              : "This email is already used by an existing account. Use a different email.",
        });
      }
    } else {
      engineer = await User.create({
        name: normalizedName,
        email: normalizedEmail,
        phone: normalizedPhone || undefined,
        password: null,
        role: "engineer",
        portal: "service_provider",
        company: req.user.company,
        companyModel: "ServiceProvider",
        specialization: normalizedSpecialization,
        isActive: true,
        isVerified: true,
        mustSetPassword: true,
        passwordSetupTokenHash: tokenHash,
        passwordSetupTokenExpiresAt: expiresAt,
      });
    }

    let emailSent = false;
    let emailDebug = null;
    try {
      await sendSetupEmail(engineer.email);
      emailSent = true;
    } catch (emailError) {
      console.error("Engineer password setup email error:", {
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
        if (wasReactivated) {
          engineer.isActive = false;
          await engineer.save();
        } else {
          await User.findByIdAndDelete(engineer._id);
        }
        return res.status(500).json({
          success: false,
          message: "Engineer created but failed to send password setup email. Please try again.",
        });
      }
    }

    return res.status(201).json({
      success: true,
      message: emailSent
        ? wasInviteResent
          ? "Engineer invite resent successfully. Password setup email sent."
          : wasReactivated
            ? "Engineer reactivated successfully. Password setup email sent."
            : "Engineer created successfully. Password setup email sent."
        : wasInviteResent
          ? "Engineer invite resent successfully. Unable to send email; share the setup link with the engineer."
          : wasReactivated
            ? "Engineer reactivated successfully. Unable to send email; share the setup link with the engineer."
            : "Engineer created successfully. Unable to send email; share the setup link with the engineer.",
      engineer: {
        id: engineer._id,
        name: engineer.name,
        email: engineer.email,
        role: engineer.role,
        companyId: engineer.company,
      },
      ...(emailSent ? {} : { setupLink, ...(emailDebug ? { emailError: emailDebug } : {}) }),
    });
  } catch (error) {
    console.error("Add Engineer Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
