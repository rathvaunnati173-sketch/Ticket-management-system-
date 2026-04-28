import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import ServiceProvider from "../models/serviceProvider.model.js";

const normalize = (value) => String(value || "").trim();

export const seedCompanyAdminIfConfigured = async () => {
  if (process.env.NODE_ENV === "production") return;

  const email = normalize(process.env.SEED_COMPANY_ADMIN_EMAIL).toLowerCase();
  const password = normalize(process.env.SEED_COMPANY_ADMIN_PASSWORD);
  const companyName = normalize(process.env.SEED_COMPANY_NAME) || "Seeded Company";

  if (!email || !password) return;

  const existing = await User.findOne({ email });

  const normalizedCompanyEmail = `${companyName.toLowerCase().replace(/[^a-z0-9]/g, "") || "company"}-${Date.now()}@company.local`;

  const company =
    (existing?.company && (await ServiceProvider.findById(existing.company))) ||
    (await ServiceProvider.create({
      name: companyName,
      email: normalizedCompanyEmail,
    }));

  const hashedPassword = await bcrypt.hash(password, 10);

  if (existing) {
    // Only "repair" accounts that are already service-provider staff or company admins.
    const allowedRoles = new Set([
      "companyAdmin",
      "sp_admin",
      "sp_manager",
      "sp_engineer",
      "engineer",
      "Engineer",
      "boss",
      "Boss",
      "mainAdmin",
      "admin",
      "Admin",
    ]);

    if (!allowedRoles.has(existing.role)) return;

    existing.name = existing.name || companyName;
    existing.password = hashedPassword;
    existing.role = existing.role === "companyAdmin" ? existing.role : "companyAdmin";
    existing.portal = "service_provider";
    existing.company = company._id;
    existing.companyModel = "ServiceProvider";
    existing.isVerified = true;
    existing.isActive = true;
    existing.mustSetPassword = false;
    existing.passwordSetupTokenHash = undefined;
    existing.passwordSetupTokenExpiresAt = undefined;
    existing.passwordSetupTokenUsedAt = undefined;

    await existing.save();
    console.log(`[SEED] Company admin updated: ${email}`);
    return;
  }

  await User.create({
    name: companyName,
    email,
    password: hashedPassword,
    role: "companyAdmin",
    portal: "service_provider",
    company: company._id,
    companyModel: "ServiceProvider",
    isVerified: true,
    isActive: true,
    mustSetPassword: false,
  });

  console.log(`[SEED] Company admin created: ${email}`);
};
