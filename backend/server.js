import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables (prefer repo-root .env when running from different CWDs)
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config({ path: path.resolve(__dirname, ".env"), override: false });

import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";

import { envVars } from "./config/envVars.js";
import connectDB from "./config/db.js";
import { seedCompanyAdminIfConfigured } from "./utils/seedCompanyAdmin.js";

// Middleware
import { errorHandler } from "./middleware/errorHandler.js";
import {
  securityHeaders,
  mongoSanitizeMiddleware,
  requestLogger,
  apiRateLimiter,
  corsOptions,
  hppProtection,
} from "./middleware/security.js";

// Legacy Routes (for backward compatibility)
import authUserRouters from "./routers/auth.user.router.js";
import authAdminRouters from "./routers/auth.admin.router.js";
import userTicketRouter from "./routers/user.ticket.router.js";
import engineerTicketRouter from "./routers/engineer.router.js";
import bossRouter from "./routers/boss.router.js";
import mainAdminRouter from "./routers/mainAdmin.router.js";
import companyRouter from "./routers/company.router.js";
import notificationRouter from "./routers/notification.router.js";
import resolutionsRouter from "./routers/resolutions.router.js";

// B2B Portal Routes
import authClientRouter from "./routers/auth.client.router.js";
import authSPRouter from "./routers/auth.sp.router.js";

const app = express();
const PORT = envVars.PORT || 3000;

// ============= EMAIL CONFIG CHECK =============
const missingEmailVars = [];
if (!String(process.env.SMTP_HOST || "").trim()) missingEmailVars.push("SMTP_HOST");
if (!String(process.env.SMTP_PORT || "").trim()) missingEmailVars.push("SMTP_PORT");
if (!String(process.env.SMTP_USER || "").trim()) missingEmailVars.push("SMTP_USER");
if (!String(process.env.SMTP_PASS || "").trim()) missingEmailVars.push("SMTP_PASS");

if (missingEmailVars.length > 0) {
  console.warn(
    `[EMAIL] SMTP is not fully configured. Missing: ${missingEmailVars.join(
      ", "
    )}. Engineer invitation emails will not be sent.`
  );
} else {
  console.log("[EMAIL] SMTP configuration detected. Invitation emails are enabled.");
}

// ============= SECURITY MIDDLEWARE =============
// Security headers with Helmet
app.use(securityHeaders);

// CORS configuration
app.use(cors(corsOptions));

// MongoDB sanitization to prevent NoSQL injection
app.use(mongoSanitizeMiddleware);

// HTTP Parameter Pollution protection
app.use(hppProtection);

// Request logging for security audit
if (envVars.NODE_ENV !== "production") {
  app.use(requestLogger);
}

// ============= BODY PARSING =============
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));
app.use(cookieParser());

// ============= RATE LIMITING =============
app.use("/api/v1", apiRateLimiter);

// ============= STATIC FILES =============
app.use("/uploads", express.static("uploads"));

// ============= HEALTH CHECK =============
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is running",
    timestamp: new Date().toISOString(),
    environment: envVars.NODE_ENV,
  });
});

// ============= API ROUTES =============

// B2B PORTAL ROUTES
// ==================

// Client Portal Authentication
app.use("/api/v1/client/auth", authClientRouter);

// Service Provider Portal Authentication
app.use("/api/v1/sp/auth", authSPRouter);

// LEGACY ROUTES (for backward compatibility)
// ==========================================

// Authentication routes
app.use("/api/v1/auth/user", authUserRouters);
app.use("/api/v1/auth/admin", authAdminRouters);

// User routes
app.use("/api/v1/user/tickets", userTicketRouter);

// Engineer routes
app.use("/api/v1/engineer/tickets", engineerTicketRouter);

// Boss/Admin routes
app.use("/api/v1/boss", bossRouter);
app.use("/api/v1/main-admin", mainAdminRouter);
app.use("/api/v1/company", companyRouter);
app.use("/api/v1/resolutions", resolutionsRouter);

// Notification routes
app.use("/api/v1/notifications", notificationRouter);

// ============= ERROR HANDLING =============
app.use(errorHandler);

// ============= 404 HANDLER =============
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// ============= UNHANDLED REJECTION HANDLER =============
process.on("unhandledRejection", (err) => {
  console.error("UNHANDLED REJECTION! 💥 Shutting down...");
  console.error(err.name, err.message);
  process.exit(1);
});

// ============= UNCAUGHT EXCEPTION HANDLER =============
process.on("uncaughtException", (err) => {
  console.error("UNCAUGHT EXCEPTION! 💥 Shutting down...");
  console.error(err.name, err.message);
  process.exit(1);
});

// ============= START SERVER =============
const server = app.listen(PORT, () => {
  console.log(`✅ Server is running on http://localhost:${PORT}`);
  console.log(`🌍 Environment: ${envVars.NODE_ENV || "development"}`);
  connectDB().then(seedCompanyAdminIfConfigured);
});

export default server;
