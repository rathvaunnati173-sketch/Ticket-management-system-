import nodemailer from "nodemailer";

const isTruthy = (value) => String(value || "").toLowerCase() === "true";
const normalize = (value) => String(value || "").trim();

const getMissingSmtpVars = () => {
  const missing = [];
  if (!normalize(process.env.SMTP_HOST)) missing.push("SMTP_HOST");
  if (!normalize(process.env.SMTP_PORT)) missing.push("SMTP_PORT");
  if (!normalize(process.env.SMTP_USER)) missing.push("SMTP_USER");
  if (!normalize(process.env.SMTP_PASS)) missing.push("SMTP_PASS");
  return missing;
};

export const isEmailConfigured = () => {
  return getMissingSmtpVars().length === 0;
};

const getTransporter = () => {
  const port = Number(normalize(process.env.SMTP_PORT) || 587);
  // Gmail SMTP on 587 uses STARTTLS (secure: false + requireTLS: true).
  // Allow override via SMTP_SECURE for other providers/ports.
  const secure = typeof process.env.SMTP_SECURE !== "undefined" ? isTruthy(process.env.SMTP_SECURE) : false;

  return nodemailer.createTransport({
    host: normalize(process.env.SMTP_HOST),
    port,
    secure,
    auth: {
      user: normalize(process.env.SMTP_USER),
      pass: normalize(process.env.SMTP_PASS),
    },
    requireTLS: !secure,
    ...(isTruthy(process.env.SMTP_DEBUG)
      ? {
          logger: true,
          debug: true,
        }
      : {}),
    ...(process.env.SMTP_TLS_REJECT_UNAUTHORIZED
      ? {
          tls: {
            rejectUnauthorized: isTruthy(process.env.SMTP_TLS_REJECT_UNAUTHORIZED),
          },
        }
      : {}),
  });
};

export const sendEmail = async ({ to, subject, text, html }) => {
  if (!isEmailConfigured()) {
    const missing = getMissingSmtpVars();
    throw new Error(
      `SMTP is not configured (missing: ${missing.join(", ")}). Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS.`
    );
  }

  const transporter = getTransporter();
  const smtpUser = normalize(process.env.SMTP_USER);
  const configuredFrom = normalize(process.env.SMTP_FROM);

  // For Gmail SMTP, using a non-matching FROM often causes delivery/auth issues.
  const isGmail = /gmail\.com$/i.test(normalize(process.env.SMTP_HOST));
  const from = isGmail ? smtpUser : configuredFrom || smtpUser;

  // Verify connection/auth (throws helpful errors; we catch upstream).
  await transporter.verify();

  await transporter.sendMail({
    from,
    to: normalize(to),
    subject,
    text,
    html,
  });
};
