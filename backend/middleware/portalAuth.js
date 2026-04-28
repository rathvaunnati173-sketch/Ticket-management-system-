/**
 * PORTAL AUTHENTICATION MIDDLEWARE
 * ================================
 * Middleware to restrict access to specific portals
 */

import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import { envVars } from "../config/envVars.js";

/**
 * Verify JWT token from cookie
 */
export const verifyToken = async (req, res, next) => {
  try {
    const token = req.cookies.jwt;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Access denied. No token provided.",
      });
    }

    const decoded = jwt.verify(token, envVars.JWT_SECRET);
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Account is deactivated",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("Token verification error:", error);
    return res.status(401).json({
      success: false,
      message: "Invalid token",
    });
  }
};

/**
 * Restrict access to Client Portal only
 */
export const clientPortalOnly = (req, res, next) => {
  if (req.user.portal !== "client") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Client portal only.",
    });
  }
  next();
};

/**
 * Restrict access to Service Provider Portal only
 */
export const spPortalOnly = (req, res, next) => {
  if (req.user.portal !== "service_provider") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Service Provider portal only.",
    });
  }
  next();
};

/**
 * Check if user has specific role(s)
 * @param {...string} roles - Allowed roles
 */
export const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${roles.join(" or ")}`,
      });
    }
    next();
  };
};

/**
 * Check if user is a Client Admin
 */
export const requireClientAdmin = (req, res, next) => {
  if (req.user.role !== "client_admin") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Client admin only.",
    });
  }
  next();
};

/**
 * Check if user is SP Admin
 */
export const requireSPAdmin = (req, res, next) => {
  if (req.user.role !== "sp_admin") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Service Provider admin only.",
    });
  }
  next();
};

/**
 * Check if user is SP Manager or Admin
 */
export const requireSPManagerOrAdmin = (req, res, next) => {
  const allowedRoles = ["sp_admin", "sp_manager"];
  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: "Access denied. Manager or Admin only.",
    });
  }
  next();
};

/**
 * Check if user is SP Engineer
 */
export const requireSPEngineer = (req, res, next) => {
  if (req.user.role !== "sp_engineer") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Engineer only.",
    });
  }
  next();
};

/**
 * Combined middleware for Client Portal routes
 */
export const clientAuth = [verifyToken, clientPortalOnly];

/**
 * Combined middleware for SP Portal routes
 */
export const spAuth = [verifyToken, spPortalOnly];
