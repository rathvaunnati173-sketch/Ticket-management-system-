/**
 * Security Middleware
 * Production-level security configurations
 */

import helmet from "helmet";
import { envVars } from "../config/envVars.js";

/**
 * Helmet configuration for security headers
 */
export const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "blob:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" },
});

/**
 * MongoDB sanitization to prevent NoSQL injection
 */
export const mongoSanitizeMiddleware = (req, res, next) => {
  const sanitizeObject = (value, key = "", level = 0) => {
    if (!value || typeof value !== "object" || level > 20) return;

    if (Array.isArray(value)) {
      value.forEach((item) => sanitizeObject(item, key, level + 1));
      return;
    }

    for (const originalKey of Object.keys(value)) {
      const currentValue = value[originalKey];
      const dangerousKey = originalKey.startsWith("$") || originalKey.includes(".");

      if (dangerousKey) {
        delete value[originalKey];
        const safeKey = originalKey.replace(/^\$+|\./g, "_");

        if (!["__proto__", "constructor", "prototype"].includes(safeKey)) {
          value[safeKey] = currentValue;
        }

        console.warn(`[SECURITY] Sanitized key: ${originalKey} from IP: ${req.ip}`);
        sanitizeObject(currentValue, originalKey, level + 1);
        continue;
      }

      sanitizeObject(currentValue, originalKey, level + 1);
    }
  };

  sanitizeObject(req.body, "body");
  sanitizeObject(req.params, "params");
  sanitizeObject(req.query, "query");

  next();
};

/**
 * Request logging for security audit
 */
export const requestLogger = (req, res, next) => {
  const timestamp = new Date().toISOString();
  const { method, originalUrl, ip } = req;
  const userAgent = req.get("user-agent") || "unknown";
  
  console.log(`[${timestamp}] ${method} ${originalUrl} - IP: ${ip} - UA: ${userAgent}`);
  
  next();
};

/**
 * Rate limiting configuration
 * In production, use Redis-backed rate limiting
 */
const rateLimitMap = new Map();

export const rateLimiter = (options = {}) => {
  const {
    windowMs = 15 * 60 * 1000, // 15 minutes
    maxRequests = 100,
    message = "Too many requests, please try again later",
  } = options;

  return (req, res, next) => {
    const key = req.user?._id?.toString() || req.ip;
    const now = Date.now();
    const windowStart = now - windowMs;

    // Get or create rate limit entry
    if (!rateLimitMap.has(key)) {
      rateLimitMap.set(key, { count: 1, resetTime: now + windowMs });
      return next();
    }

    const entry = rateLimitMap.get(key);

    // Reset if window has passed
    if (now > entry.resetTime) {
      rateLimitMap.set(key, { count: 1, resetTime: now + windowMs });
      return next();
    }

    // Check limit
    if (entry.count >= maxRequests) {
      return res.status(429).json({
        success: false,
        message,
        retryAfter: Math.ceil((entry.resetTime - now) / 1000),
      });
    }

    entry.count++;
    next();
  };
};

/**
 * API rate limiting for general endpoints
 */
export const apiRateLimiter = rateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 60, // 60 requests per minute
  message: "Too many requests, please slow down",
});

/**
 * CORS configuration
 */
export const corsOptions = {
  origin: envVars.NODE_ENV === "production" 
    ? [process.env.FRONTEND_URL] 
    : ["http://localhost:5173", "http://localhost:3000"],
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
  allowedHeaders: ["Content-Type", "Authorization"],
  exposedHeaders: ["X-Total-Count"],
  maxAge: 86400, // 24 hours
};

/**
 * HPP (HTTP Parameter Pollution) protection
 * Prevents attackers from passing duplicate parameters to pollute queries
 */
export const hppProtection = (req, res, next) => {
  // Get raw query string from URL
  const url = new URL(req.url, `http://${req.headers.host}`);
  const params = url.searchParams;

  // Check for duplicate parameters and clean them
  const seenParams = new Set();
  const duplicates = [];

  for (const key of params.keys()) {
    if (seenParams.has(key)) {
      duplicates.push(key);
    } else {
      seenParams.add(key);
    }
  }

  // If duplicates found, rebuild URL with only first occurrence of each param
  if (duplicates.length > 0) {
    const cleanedParams = new URLSearchParams();
    seenParams.forEach(key => {
      cleanedParams.set(key, params.get(key));
    });

    // Update the URL with cleaned query string
    url.search = cleanedParams.toString();
    req.url = url.pathname + url.search;

    console.warn(`[SECURITY] HPP attack detected from IP: ${req.ip}. Duplicates: ${duplicates.join(', ')}`);
  }

  next();
};
