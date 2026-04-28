/**
 * Role-Based Access Control Middleware
 * Middleware for authorization based on user roles
 */

import {
  ALL_SUBCATEGORIES,
  isValidMainCategory,
  isValidMainSubcategoryPair,
  resolveMainCategoryForSubcategory,
} from "../utils/ticketCategories.js";

const roleAliases = {
  sp_admin: "boss",
  sp_manager: "boss",
  sp_engineer: "engineer",
  client_user: "user",
  client_admin: "user",
  admin: "boss",
  boss: "boss",
  mainadmin: "mainAdmin",
  main_admin: "mainAdmin",
  mainAdmin: "mainAdmin",
  companyadmin: "companyAdmin",
  company_admin: "companyAdmin",
  companyAdmin: "companyAdmin",
  engineer: "engineer",
  user: "user",
  Admin: "boss",
  Boss: "boss",
  Engineer: "engineer",
  User: "user",
};

const normalizeRole = (role) => {
  if (!role) return role;
  return roleAliases[role] || roleAliases[String(role).toLowerCase()] || String(role).toLowerCase();
};

/**
 * Check if user has specific role
 * Usage: app.get("/api/admin", authorize("boss"), controller)
 */
export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized - No user found",
      });
    }

    // Check if user's role is in allowed roles
    const userRole = normalizeRole(req.user.role);
    const normalizedAllowedRoles = allowedRoles.map(normalizeRole);

    if (!normalizedAllowedRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${allowedRoles.join(
          " or "
        )}, Your role: ${req.user.role}`,
      });
    }

    next();
  };
};

/**
 * Validate ticket ID parameter
 */
export const validateTicketId = (req, res, next) => {
  const { ticketId, id } = req.params;
  const idToCheck = ticketId || id;
  
  if (!idToCheck) {
    return res.status(400).json({
      success: false,
      message: "Ticket ID is required",
    });
  }
  
  // MongoDB ObjectId is 24 characters hex string
  const objectIdPattern = /^[0-9a-fA-F]{24}$/;
  if (!objectIdPattern.test(idToCheck)) {
    return res.status(400).json({
      success: false,
      message: "Invalid ticket ID format",
    });
  }
  
  next();
};

/**
 * Validate request body for ticket creation
 */
export const validateTicketCreate = (req, res, next) => {
  const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
  const description =
    typeof req.body.description === "string" ? req.body.description.trim() : "";
  const rawLegacyCategory = typeof req.body.category === "string" ? req.body.category.trim() : "";
  const rawMainCategory =
    typeof req.body.mainCategory === "string" ? req.body.mainCategory.trim() : "";
  const rawSubCategory =
    typeof req.body.subCategory === "string" ? req.body.subCategory.trim() : "";
  const errors = [];

  const normalizeCategoryKey = (value) => {
    const text = String(value || "")
      // undo common HTML entity escaping that may happen via middleware/client
      .replace(/&#x2f;|&#47;|&sol;/gi, "/")
      .replace(/&amp;/gi, "&")
      .replace(/&quot;/gi, '"')
      .replace(/&#x27;|&#39;/gi, "'")
      .trim();

    return text
      .toLowerCase()
      .replace(/\s+/g, " ")
      .replace(/\s*\/\s*/g, " / ")
      .trim();
  };
  
  if (!title || title.length < 3) {
    errors.push("Title is required and must be at least 3 characters");
  }
  
  if (!description || description.length < 3) {
    errors.push("Description is required and must be at least 3 characters");
  }
  
  const incomingSubCategory = rawSubCategory || rawLegacyCategory;

  if (!incomingSubCategory) {
    errors.push("Subcategory is required");
  }
  
  const validSubcategories = new Set(ALL_SUBCATEGORIES);

  // Allow minor category variations from UI/manual input
  const categoryAliasMap = {
    "hardware": "Hardware Issue",
    "hardware issue": "Hardware Issue",
    "software": "Software Issue",
    "software issue": "Software Issue",
    "network": "Network Problem",
    "network issue": "Network Problem",
    "network problem": "Network Problem",
    "account": "Account Access",
    "account access": "Account Access",
    "data recovery": "Data Recovery",
    "security": "Security Concern",
    "security concern": "Security Concern",
    "performance": "Performance Issue",
    "performance issue": "Performance Issue",
    "feature": "Feature Request",
    "feature request": "Feature Request",
    "other": "Other",
    "electrical": "Electrical Maintenance Technician",
    "electrical maintenance": "Electrical Maintenance Technician",
    "electrical maintenance technician": "Electrical Maintenance Technician",
    "hvac": "AC / HVAC Technician",
    "ac": "AC / HVAC Technician",
    "ac hvac": "AC / HVAC Technician",
    "ac / hvac technician": "AC / HVAC Technician",
    "plumbing": "Plumbing Technician",
    "plumbing technician": "Plumbing Technician",
    "carpenter": "Carpenter / Door Maintenance Technician",
    "door maintenance": "Carpenter / Door Maintenance Technician",
    "carpenter / door maintenance technician": "Carpenter / Door Maintenance Technician",
    "facility maintenance": "Facility Maintenance Technician",
    "facility maintenance technician": "Facility Maintenance Technician",
    "desktop hardware": "Desktop Hardware",
    "laptop repair": "Laptop Repair",
    "printer": "Printer / Scanner",
    "printer / scanner": "Printer / Scanner",
    "peripheral": "Peripheral Device",
    "peripheral device": "Peripheral Device",
    "hardware installation": "Hardware Installation",
    "general inquiry": "General Inquiry",
    "other issue": "Other Issue",
  };

  const normalizedKey = normalizeCategoryKey(incomingSubCategory);
  const normalizedSubCategory = categoryAliasMap[normalizedKey] || incomingSubCategory;
  
  if (incomingSubCategory && !validSubcategories.has(normalizedSubCategory)) {
    errors.push(
      `Invalid subcategory. Valid options: ${Array.from(validSubcategories).join(", ")}`
    );
  }

  if (rawMainCategory && !isValidMainCategory(rawMainCategory)) {
    errors.push(
      `Invalid main category. Valid options: IT Support, Maintenance / Facility, General Issues, Other`
    );
  }

  const resolvedMainCategory =
    rawMainCategory || resolveMainCategoryForSubcategory(normalizedSubCategory);

  if (rawMainCategory && normalizedSubCategory && !isValidMainSubcategoryPair(rawMainCategory, normalizedSubCategory)) {
    errors.push(
      `Subcategory "${normalizedSubCategory}" does not belong to main category "${rawMainCategory}"`
    );
  }
  
  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors,
    });
  }

  // Persist normalized values for controller usage
  req.body.title = title;
  req.body.description = description;
  req.body.category = normalizedSubCategory;
  req.body.subCategory = normalizedSubCategory;
  req.body.mainCategory = resolvedMainCategory;
  
  next();
};

/**
 * Sanitize user input to prevent XSS
 */
export const sanitizeInput = (req, res, next) => {
  const sanitize = (str) => {
    if (typeof str !== 'string') return str;
    return str
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      ;
  };
  
  // Sanitize body
  if (req.body) {
    Object.keys(req.body).forEach(key => {
      if (typeof req.body[key] === 'string') {
        req.body[key] = sanitize(req.body[key]);
      }
    });
  }
  
  next();
};

/**
 * Verify user can only access their own resources
 * Usage: app.get("/api/user/profile/:userId", verifyOwnership, controller)
 */
export const verifyOwnership = (req, res, next) => {
  const userId = req.params.userId || req.body.userId;

  const userRole = normalizeRole(req.user.role);

  if (userRole !== "boss" && req.user._id.toString() !== userId) {
    return res.status(403).json({
      success: false,
      message: "Access denied - You can only access your own data",
    });
  }

  next();
};

/**
 * Verify engineer can only access tickets assigned to them
 */
export const verifyEngineerAccess = async (req, res, next) => {
  try {
    const ticketId = req.params.ticketId || req.params.id;
    const { default: Ticket } = await import("../models/ticket.model.js");

    const ticket = await Ticket.findById(ticketId);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    // Allow if engineer is assigned or if role is boss
    const userRole = normalizeRole(req.user.role);

    const serviceProviderId =
      req.user?.companyModel === "ServiceProvider" ? req.user.company : null;

    if (serviceProviderId) {
      if (ticket.serviceProvider) {
        if (String(ticket.serviceProvider) !== String(serviceProviderId)) {
          return res.status(403).json({
            success: false,
            message: "Access denied - Ticket does not belong to your company",
          });
        }
      } else {
        // Legacy tickets might not have `serviceProvider` stored. Use a scoped lookup.
        const { buildTicketScopeFilterForServiceProvider } = await import(
          "../utils/ticketScope.js"
        );
        const scopeFilter = await buildTicketScopeFilterForServiceProvider(serviceProviderId);
        const isInScope = await Ticket.exists({ _id: ticketId, ...scopeFilter });
        if (!isInScope) {
          return res.status(403).json({
            success: false,
            message: "Access denied - Ticket does not belong to your company",
          });
        }
      }
    }

    if (
      userRole === "engineer" &&
      (!ticket.assignedTo || ticket.assignedTo.toString() !== req.user._id.toString())
    ) {
      return res.status(403).json({
        success: false,
        message: "Access denied - Ticket not assigned to you",
      });
    }

    // Boss can access all
    if (userRole === "boss") {
      next();
      return;
    }

    next();
  } catch (error) {
    console.error("Engineer Access Verification Error:", error);
    res.status(500).json({
      success: false,
      message: "Error verifying access",
    });
  }
};

/**
 * Check if user account is active and verified
 */
export const checkAccountStatus = (req, res, next) => {
  if (!req.user.isActive) {
    return res.status(403).json({
      success: false,
      message:
        "Account is deactivated. Please contact administrator.",
    });
  }

  next();
};

/**
 * Rate limiting for specific operations
 * Prevents abuse
 */
const requestCounts = new Map();

export const rateLimitByUser = (maxRequests = 100, windowMs = 60000) => {
  return (req, res, next) => {
    const userId = req.user._id.toString();
    const key = `${userId}-${Date.now() / windowMs}`;

    requestCounts.set(key, (requestCounts.get(key) || 0) + 1);

    if (requestCounts.get(key) > maxRequests) {
      return res.status(429).json({
        success: false,
        message: "Too many requests. Please try again later.",
      });
    }

    next();
  };
};

/**
 * Log user actions for audit trail
 */
export const auditLog = (action) => {
  return (req, res, next) => {
    // Log to database (implement as needed)
    console.log(`[AUDIT] ${req.user.email} - ${action} - ${new Date()}`);
    next();
  };
};
