import Ticket from "../models/ticket.model.js";
import Notification from "../models/notification.model.js";
import StatusHistory from "../models/statusHistory.model.js";
import User from "../models/user.model.js";
import ClientCompany from "../models/clientCompany.model.js";
import ServiceProvider from "../models/serviceProvider.model.js";
import Proof from "../models/proof.model.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { deleteFile, generatePublicUrl } from "../middleware/fileUpload.js";
import {
  getAllowedEngineerSpecializationsForCompanyType,
  getCompanyTypeForTicketCategory,
  isAllowedCategoryForCompanyType,
} from "../utils/companyTypeFilters.js";
import { getPreferredSpecializationsForCategory } from "../utils/categorySpecialization.js";
import { buildExactInsensitiveRegex } from "../utils/mongoTextMatch.js";

/**
 * USER CONTROLLER
 * Actions: Create ticket, view own tickets, add comments, acknowledge resolution
 */

const isUserRole = (role) => ["user", "client_user"].includes(role);
const isEngineerRole = (role) => ["engineer", "Engineer", "sp_engineer"].includes(role);
const isBossRole = (role) =>
  [
    "boss",
    "Boss",
    "sp_admin",
    "sp_manager",
    "admin",
    "Admin",
    "mainAdmin",
    "companyAdmin",
  ].includes(role);

const CATEGORY_TO_SPECIALIZATION = {
  "Hardware Issue": "Hardware",
  "Software Issue": "Software",
  "Network Problem": "Network",
  "Data Recovery": "Database",
  "Security Concern": "Security",
  "Performance Issue": "Infrastructure",

  "Electrical Maintenance Technician": "Electrical",
  "AC / HVAC Technician": "HVAC",
  "Plumbing Technician": "Plumbing",
  "Carpenter / Door Maintenance Technician": "Carpenter / Door Maintenance Technician",
  "Facility Maintenance Technician": "Facility Maintenance Technician",
  "Desktop Hardware": "Hardware",
  "Laptop Repair": "Hardware",
  "Printer / Scanner": "Hardware",
  "Peripheral Device": "Hardware",
  "Hardware Installation": "Hardware",
};

const getRequiredSpecialization = (category) =>
  CATEGORY_TO_SPECIALIZATION[category] || null;

const normalizeStatusKey = (status) =>
  String(status || "")
    .replace(/[\s_]+/g, "")
    .toLowerCase();

const isAwaitingUserConfirmation = (status) => {
  const normalized = normalizeStatusKey(status);
  return normalized === "waitingforuserconfirmation" || normalized === "resolved";
};

// ============= CREATE TICKET =============
export const createTicket = asyncHandler(async (req, res) => {
  const { title, description, category, mainCategory, subCategory, priority, attachments } = req.body;
  const effectiveSubCategory = subCategory || category;
  const effectiveMainCategory = mainCategory || null;

  // Validation
  if (!title || !description || !effectiveSubCategory) {
    return res.status(400).json({
      success: false,
      message: "Title, description, and subcategory are required",
    });
  }

  let serviceProviderId = null;
  let serviceProviderCompanyType = null;
  let assignedEngineer = null;
  const requiredSpecialization = getRequiredSpecialization(effectiveSubCategory);
  const preferredSpecializations = getPreferredSpecializationsForCategory(effectiveSubCategory);
  const categoryCompanyType = getCompanyTypeForTicketCategory(effectiveSubCategory);
  const desiredCompanyType = categoryCompanyType;
  const categorySpecializationPool = categoryCompanyType
    ? getAllowedEngineerSpecializationsForCompanyType(categoryCompanyType)
    : null;

  const buildSpecializationOr = (values) =>
    (Array.isArray(values) ? values : [])
      .map(buildExactInsensitiveRegex)
      .filter(Boolean)
      .map((pattern) => ({ specialization: pattern }));

  const findBestEngineerInCompanies = async ({ companyIds, baseFilter }) => {
    const companyFilter =
      Array.isArray(companyIds) && companyIds.length ? { company: { $in: companyIds } } : {};

    if (preferredSpecializations.length) {
      for (const specialization of preferredSpecializations) {
        const pattern = buildExactInsensitiveRegex(specialization);
        const match = await User.findOne({
          ...baseFilter,
          ...companyFilter,
          specialization: pattern || specialization,
        }).sort({ "engineerStats.totalTicketsAssigned": 1, createdAt: 1 });
        if (match) return match;
      }
    }

    if (requiredSpecialization) {
      const pattern = buildExactInsensitiveRegex(requiredSpecialization);
      const match = await User.findOne({
        ...baseFilter,
        ...companyFilter,
        specialization: pattern || requiredSpecialization,
      }).sort({ "engineerStats.totalTicketsAssigned": 1, createdAt: 1 });
      if (match) return match;
    }

    if (Array.isArray(categorySpecializationPool) && categorySpecializationPool.length) {
      const poolOr = buildSpecializationOr(categorySpecializationPool);
      const match = await User.findOne({
        ...baseFilter,
        ...companyFilter,
        ...(poolOr.length ? { $or: poolOr } : { specialization: { $in: categorySpecializationPool } }),
      }).sort({ "engineerStats.totalTicketsAssigned": 1, createdAt: 1 });
      if (match) return match;
    }

    return null;
  };

  const normalizeKey = (value) => String(value || "").trim().toLowerCase();

  // Find service provider from the user's linked client company
  if (req.user.company && req.user.companyModel === "ClientCompany") {
    const clientCompany = await ClientCompany.findById(req.user.company).select("serviceProvider");
    serviceProviderId = clientCompany?.serviceProvider || null;
  } else if (req.user.company && req.user.companyModel === "ServiceProvider") {
    // Fallback for legacy/direct SP-linked users
    serviceProviderId = req.user.company;
  }

  // Legacy fallback: user has a stored support company
  if (!serviceProviderId && req.user.serviceProvider) {
    serviceProviderId = req.user.serviceProvider;
  }

  // If user is linked to a company, but the ticket category clearly maps to a different company type,
  // route the ticket to the responsible company type (and only assign within that company).
  if (serviceProviderId && desiredCompanyType) {
    const currentServiceProvider = await ServiceProvider.findById(serviceProviderId)
      .select("_id companyType isActive")
      .lean();
    serviceProviderCompanyType = currentServiceProvider?.companyType || null;

    if (normalizeKey(serviceProviderCompanyType) !== normalizeKey(desiredCompanyType)) {
      const desiredCompanyTypePattern = buildExactInsensitiveRegex(desiredCompanyType);
      const routedServiceProviders = await ServiceProvider.find({
        isActive: true,
        ...(desiredCompanyTypePattern
          ? { companyType: desiredCompanyTypePattern }
          : { companyType: desiredCompanyType }),
      })
        .sort({ isDefault: -1, createdAt: 1 })
        .select("_id companyType")
        .lean();

      const routedIds = routedServiceProviders.map((sp) => sp._id);

      if (!routedIds.length) {
        // Don't block ticket creation. Fall back to the user's linked company (or later default routing)
        // and leave the ticket unassigned if no compatible engineer exists there.
        serviceProviderCompanyType = currentServiceProvider?.companyType || null;
        assignedEngineer = null;
      } else {
        // Prefer the company that actually has a compatible engineer.
        assignedEngineer =
          (await findBestEngineerInCompanies({
            companyIds: routedIds,
            baseFilter: {
              companyModel: "ServiceProvider",
              role: { $in: ["sp_engineer", "engineer", "Engineer"] },
              isActive: true,
              "engineerStats.isAvailable": { $ne: false },
            },
          })) ||
          (await findBestEngineerInCompanies({
            companyIds: routedIds,
            baseFilter: {
              companyModel: "ServiceProvider",
              role: { $in: ["sp_engineer", "engineer", "Engineer"] },
              isActive: true,
            },
          }));

        const routedServiceProvider = assignedEngineer?.company
          ? routedServiceProviders.find((sp) => String(sp._id) === String(assignedEngineer.company))
          : routedServiceProviders[0];

        serviceProviderId = routedServiceProvider._id;
        serviceProviderCompanyType = routedServiceProvider.companyType || desiredCompanyType;
      }
    }
  }

  // If user isn't linked to any company, route automatically based on ticket category -> company type.
  if (!serviceProviderId) {
    if (desiredCompanyType) {
      const desiredCompanyTypePattern = buildExactInsensitiveRegex(desiredCompanyType);
      const routedServiceProviders = await ServiceProvider.find({
        isActive: true,
        ...(desiredCompanyTypePattern
          ? { companyType: desiredCompanyTypePattern }
          : { companyType: desiredCompanyType }),
      })
        .sort({ isDefault: -1, createdAt: 1 })
        .select("_id companyType")
        .lean();

      const routedIds = routedServiceProviders.map((sp) => sp._id);

      if (!routedIds.length) {
        // Don't block ticket creation. We'll fall back to default support company selection later.
        assignedEngineer = null;
        // Keep serviceProviderId unset so the legacy fallback below can pick a default service provider.
      } else {
        assignedEngineer =
          (await findBestEngineerInCompanies({
            companyIds: routedIds,
            baseFilter: {
              companyModel: "ServiceProvider",
              role: { $in: ["sp_engineer", "engineer", "Engineer"] },
              isActive: true,
              "engineerStats.isAvailable": { $ne: false },
            },
          })) ||
          (await findBestEngineerInCompanies({
            companyIds: routedIds,
            baseFilter: {
              companyModel: "ServiceProvider",
              role: { $in: ["sp_engineer", "engineer", "Engineer"] },
              isActive: true,
            },
          }));

        const routedServiceProvider = assignedEngineer?.company
          ? routedServiceProviders.find((sp) => String(sp._id) === String(assignedEngineer.company))
          : routedServiceProviders[0];

        serviceProviderId = routedServiceProvider._id;
        serviceProviderCompanyType = routedServiceProvider.companyType || desiredCompanyType;
      }
    }

    // Best-effort routing: pick a service provider that has an available compatible engineer.
    // This works even if companyType is misconfigured.
    if (!serviceProviderId && preferredSpecializations.length) {
      const preferredOr = buildSpecializationOr(preferredSpecializations);

      const exactEngineer = await User.findOne({
        companyModel: "ServiceProvider",
        role: { $in: ["sp_engineer", "engineer", "Engineer"] },
        isActive: true,
        "engineerStats.isAvailable": { $ne: false },
        ...(preferredOr.length ? { $or: preferredOr } : {}),
      })
        .sort({ "engineerStats.totalTicketsAssigned": 1, createdAt: 1 })
        .select("company");

      if (exactEngineer?.company) {
        serviceProviderId = exactEngineer.company;
      }
    } else if (!serviceProviderId && requiredSpecialization) {
      const requiredPattern = buildExactInsensitiveRegex(requiredSpecialization);
      const exactEngineer = await User.findOne({
        companyModel: "ServiceProvider",
        role: { $in: ["sp_engineer", "engineer", "Engineer"] },
        isActive: true,
        "engineerStats.isAvailable": { $ne: false },
        ...(requiredPattern ? { specialization: requiredPattern } : { specialization: requiredSpecialization }),
      })
        .sort({ "engineerStats.totalTicketsAssigned": 1, createdAt: 1 })
        .select("company");

      if (exactEngineer?.company) {
        serviceProviderId = exactEngineer.company;
      }
    }

    if (!serviceProviderId && Array.isArray(categorySpecializationPool) && categorySpecializationPool.length) {
      const poolOr = categorySpecializationPool
        .map(buildExactInsensitiveRegex)
        .filter(Boolean)
        .map((pattern) => ({ specialization: pattern }));
      const poolEngineer = await User.findOne({
        companyModel: "ServiceProvider",
        role: { $in: ["sp_engineer", "engineer", "Engineer"] },
        isActive: true,
        "engineerStats.isAvailable": { $ne: false },
        ...(poolOr.length ? { $or: poolOr } : { specialization: { $in: categorySpecializationPool } }),
      })
        .sort({ "engineerStats.totalTicketsAssigned": 1, createdAt: 1 })
        .select("company");

      if (poolEngineer?.company) {
        serviceProviderId = poolEngineer.company;
      }
    }

    if (!serviceProviderId) {
      const generalSupportPattern = buildExactInsensitiveRegex("General Support");
      const generalEngineer = await User.findOne({
        companyModel: "ServiceProvider",
        role: { $in: ["sp_engineer", "engineer", "Engineer"] },
        isActive: true,
        "engineerStats.isAvailable": { $ne: false },
        ...(generalSupportPattern ? { specialization: generalSupportPattern } : { specialization: "General Support" }),
      })
        .sort({ "engineerStats.totalTicketsAssigned": 1, createdAt: 1 })
        .select("company");

      if (generalEngineer?.company) {
        serviceProviderId = generalEngineer.company;
      }
    }

    const defaultServiceProvider =
      (await ServiceProvider.findOne({ isDefault: true, isActive: true })
        .select("_id companyType")
        .lean()) ||
      (await ServiceProvider.findOne({ isDefault: true })
        .select("_id companyType")
        .lean());

    const fallbackServiceProvider =
      (serviceProviderId ? { _id: serviceProviderId, companyType: null } : null) ||
      defaultServiceProvider ||
      (await ServiceProvider.findOne({ isActive: true })
        .sort({ createdAt: 1 })
        .select("_id companyType")
        .lean()) ||
      (await ServiceProvider.findOne()
        .sort({ createdAt: 1 })
        .select("_id companyType")
        .lean());

    if (!fallbackServiceProvider) {
      return res.status(400).json({
        success: false,
        message: "Unable to identify the support company for this ticket. No support companies exist.",
      });
    }

    serviceProviderId = fallbackServiceProvider._id;
    serviceProviderCompanyType = fallbackServiceProvider.companyType || null;

    // Persist for future tickets (legacy user records)
    await User.updateOne(
      { _id: req.user._id, serviceProvider: null },
      { $set: { serviceProvider: serviceProviderId } }
    );
  }

  if (serviceProviderId && !serviceProviderCompanyType) {
    const serviceProvider = await ServiceProvider.findById(serviceProviderId)
      .select("companyType")
      .lean();
    serviceProviderCompanyType = serviceProvider?.companyType || null;
    if (serviceProviderCompanyType && !isAllowedCategoryForCompanyType(serviceProviderCompanyType, effectiveSubCategory)) {
      return res.status(400).json({
        success: false,
        message: `Category "${effectiveSubCategory}" is not allowed for this support company type (${serviceProviderCompanyType}).`,
      });
    }
  } else if (serviceProviderCompanyType && !isAllowedCategoryForCompanyType(serviceProviderCompanyType, effectiveSubCategory)) {
    return res.status(400).json({
      success: false,
      message: `Category "${effectiveSubCategory}" is not allowed for this support company type (${serviceProviderCompanyType}).`,
    });
  }

  const pickEngineer = async (baseFilter = {}) => {
    const hasSpecializationSignal =
      preferredSpecializations.length ||
      Boolean(requiredSpecialization) ||
      (Array.isArray(categorySpecializationPool) && categorySpecializationPool.length);

    if (preferredSpecializations.length) {
      for (const specialization of preferredSpecializations) {
        const pattern = buildExactInsensitiveRegex(specialization);
        const preferredMatch = await User.findOne({
          ...baseFilter,
          specialization: pattern || specialization,
        }).sort({ "engineerStats.totalTicketsAssigned": 1, createdAt: 1 });
        if (preferredMatch) return preferredMatch;
      }
    }

    if (requiredSpecialization) {
      const requiredPattern = buildExactInsensitiveRegex(requiredSpecialization);
      const exactMatch = await User.findOne({
        ...baseFilter,
        specialization: requiredPattern || requiredSpecialization,
      }).sort({ "engineerStats.totalTicketsAssigned": 1, createdAt: 1 });
      if (exactMatch) return exactMatch;
    }

    if (Array.isArray(categorySpecializationPool) && categorySpecializationPool.length) {
      const poolOr = categorySpecializationPool
        .map(buildExactInsensitiveRegex)
        .filter(Boolean)
        .map((pattern) => ({ specialization: pattern }));
      const poolMatch = await User.findOne({
        ...baseFilter,
        ...(poolOr.length ? { $or: poolOr } : { specialization: { $in: categorySpecializationPool } }),
      }).sort({ "engineerStats.totalTicketsAssigned": 1, createdAt: 1 });
      if (poolMatch) return poolMatch;
    }

    // If the category doesn't indicate a specialization, fall back to general/any.
    if (!hasSpecializationSignal) {
      const generalSupport = await User.findOne({
        ...baseFilter,
        specialization: buildExactInsensitiveRegex("General Support") || "General Support",
      }).sort({ "engineerStats.totalTicketsAssigned": 1, createdAt: 1 });
      if (generalSupport) return generalSupport;

      return User.findOne(baseFilter).sort({ "engineerStats.totalTicketsAssigned": 1, createdAt: 1 });
    }

    // Otherwise, stay unassigned if no compatible engineer exists.
    return null;
  };

  // Auto-assign to the least-loaded compatible engineer in that service provider
  if (serviceProviderId && !assignedEngineer) {
    assignedEngineer = await pickEngineer({
      company: serviceProviderId,
      companyModel: "ServiceProvider",
      role: { $in: ["sp_engineer", "engineer", "Engineer"] },
      isActive: true,
      "engineerStats.isAvailable": { $ne: false },
    });

    if (!assignedEngineer) {
      assignedEngineer = await pickEngineer({
        company: serviceProviderId,
        companyModel: "ServiceProvider",
        role: { $in: ["sp_engineer", "engineer", "Engineer"] },
        isActive: true,
      });
    }
  }

  // If no engineer is available within the mapped service provider, leave unassigned.

  const initialStatus = assignedEngineer ? "Assigned" : "Open";

  const ticket = await Ticket.create({
    title,
    description,
    category: effectiveSubCategory,
    mainCategory: effectiveMainCategory,
    subCategory: effectiveSubCategory,
    priority: priority || "Low",
    status: initialStatus,
    user: req.user._id,
    serviceProvider: serviceProviderId || null,
    clientCompany: req.user.companyModel === "ClientCompany" ? req.user.company : null,
    assignedTo: assignedEngineer?._id || null,
    attachments: attachments || [],
  });

  if (assignedEngineer) {
    assignedEngineer.assignedTickets = assignedEngineer.assignedTickets || [];
    assignedEngineer.assignedTickets.push(ticket._id);
    assignedEngineer.engineerStats = assignedEngineer.engineerStats || {};
    assignedEngineer.engineerStats.totalTicketsAssigned =
      Number(assignedEngineer.engineerStats.totalTicketsAssigned || 0) + 1;
    await assignedEngineer.save();

    await StatusHistory.create({
      ticket: ticket._id,
      previousStatus: "Open",
      currentStatus: "Assigned",
      changedBy: req.user._id,
      changedByRole: req.user.role,
      reason: `Auto-assigned to ${assignedEngineer.name}`,
    });

    await Notification.create({
      user: assignedEngineer._id,
      ticket: ticket._id,
      type: "ticket_assigned",
      title: "New Ticket Assigned",
      message: `Ticket "${ticket.title}" has been assigned to you`,
      triggeredBy: req.user._id,
      data: {
        assignedEngineer: assignedEngineer._id,
      },
    });
  }

  // Notify company admins/managers that a new ticket has arrived
  if (serviceProviderId) {
    const bossUsers = await User.find({
      company: serviceProviderId,
      companyModel: "ServiceProvider",
      role: { $in: ["sp_admin", "sp_manager", "boss", "Boss", "admin", "Admin"] },
      isActive: true,
    }).select("_id");

    if (bossUsers.length) {
      await Notification.insertMany(
        bossUsers.map((bossUser) => ({
          user: bossUser._id,
          ticket: ticket._id,
          type: "ticket_created",
          title: "New Client Ticket",
          message: `A new ticket "${ticket.title}" was created by ${req.user.name}`,
          triggeredBy: req.user._id,
        }))
      );
    }
  }

  await ticket.populate("user", "name email");
  await ticket.populate("assignedTo", "name email specialization");

  res.status(201).json({
    success: true,
    message: assignedEngineer
      ? "Ticket created and assigned to company engineer"
      : "Ticket created successfully",
    ticket,
  });
});

// ============= GET USER'S TICKETS =============
export const getMyTickets = asyncHandler(async (req, res) => {
  const { status, priority, category, sortBy = "-createdAt" } = req.query;

  // Build filter
  const filter = { user: req.user._id };

  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (category) filter.category = category;

  const tickets = await Ticket.find(filter)
    .sort(sortBy)
    .populate("assignedTo", "name email specialization")
    .populate("user", "name email")
    .populate("proofs", "originalName publicUrl isVerified createdAt")
    .select(
      "title description status priority category mainCategory subCategory createdAt assignedTo resolvedAt solvedAt engineerComment engineerProofImage metrics satisfaction proofs billingAmount billingStatus paymentStatus"
    );

  // Add resolution time info
  const ticketsWithTime = tickets.map((ticket) => ({
    ...ticket._doc,
    proofCount: ticket.proofs?.length || 0,
    verifiedProofCount: (ticket.proofs || []).filter((proof) => proof.isVerified).length,
    resolutionTimeHours: ticket.metrics?.resolutionTime
      ? (ticket.metrics.resolutionTime / (1000 * 60 * 60)).toFixed(2)
      : null,
  }));

  res.status(200).json({
    success: true,
    count: tickets.length,
    tickets: ticketsWithTime,
  });
});

// ============= GET SINGLE TICKET =============
export const getTicketDetails = asyncHandler(async (req, res) => {
  const { ticketId } = req.params;

  const ticket = await Ticket.findById(ticketId)
    .populate("user", "name email phone")
    .populate("assignedTo", "name email specialization")
    .populate("publicComments.author", "name email role")
    .populate("assignmentHistory.engineer", "name email")
    .populate("assignmentHistory.assignedBy", "name")
    .populate("proofs")
    .lean();

  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  // Verify user owns this ticket or is engineer/boss
  if (
    ticket.user._id.toString() !== req.user._id.toString() &&
    isUserRole(req.user.role)
  ) {
    return res.status(403).json({
      success: false,
      message: "Access denied",
    });
  }

  // Get status history
  const statusHistory = await StatusHistory.find({ ticket: ticketId })
    .sort({ createdAt: -1 })
    .populate("changedBy", "name email role");

  const hasClosedHistory = statusHistory.some(
    (entry) => String(entry.currentStatus || "").trim().toLowerCase() === "closed"
  );
  const isClosedTicket = String(ticket.status || "").trim().toLowerCase() === "closed";
  if (isClosedTicket && !hasClosedHistory) {
    const previousStatus = statusHistory[0]?.currentStatus || "ApprovedByUser";
    statusHistory.unshift({
      previousStatus,
      currentStatus: "Closed",
      changedBy: { name: "Main Admin", role: "mainAdmin" },
      changedByRole: "mainAdmin",
      reason: "Payment verified and ticket closed",
      createdAt: ticket.closedAt || ticket.updatedAt || new Date(),
    });
  }

  res.status(200).json({
    success: true,
    ticket: {
      ...ticket,
      statusHistory,
      resolutionTimeHours: ticket.metrics?.resolutionTime
        ? (ticket.metrics.resolutionTime / (1000 * 60 * 60)).toFixed(2)
        : null,
    },
  });
});

// ============= ADD PUBLIC COMMENT =============
export const addPublicComment = asyncHandler(async (req, res) => {
  const { ticketId } = req.params;
  const { text } = req.body;

  if (!text || text.trim() === "") {
    return res.status(400).json({
      success: false,
      message: "Comment text is required",
    });
  }

  const ticket = await Ticket.findById(ticketId);

  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  // Add comment
  ticket.publicComments.push({
    author: req.user._id,
    text: text.trim(),
    createdAt: new Date(),
  });

  await ticket.save();

  // Notify engineer if user commented
  if (ticket.assignedTo && isUserRole(req.user.role)) {
    await Notification.create({
      user: ticket.assignedTo,
      ticket: ticketId,
      type: "comment_added",
      title: "New Comment",
      message: `${req.user.name} commented on ticket #${ticketId}`,
      triggeredBy: req.user._id,
    });
  }

  // Notify user if engineer commented
  if (isEngineerRole(req.user.role)) {
    await Notification.create({
      user: ticket.user,
      ticket: ticketId,
      type: "comment_added",
      title: "New Comment from Engineer",
      message: `${req.user.name} commented on your ticket`,
      triggeredBy: req.user._id,
    });
  }

  res.status(201).json({
    success: true,
    message: "Comment added successfully",
    comment: ticket.publicComments[ticket.publicComments.length - 1],
  });
});

// ============= ACKNOWLEDGE RESOLUTION =============
export const acknowledgeResolution = asyncHandler(async (req, res) => {
  const { ticketId } = req.params;
  const { acknowledgementNotes } = req.body;

  const ticket = await Ticket.findById(ticketId);

  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  // Only user can acknowledge their own ticket
  if (ticket.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: "Only the ticket creator can acknowledge resolution",
    });
  }

  if (!["Resolved", "WaitingForUserConfirmation"].includes(ticket.status)) {
    return res.status(400).json({
      success: false,
      message: "Can only acknowledge solved tickets",
    });
  }

  ticket.userAcknowledgement = {
    acknowledged: true,
    acknowledgedAt: new Date(),
    acknowledgementNotes: acknowledgementNotes || "",
  };

  const previousStatus = ticket.status;

  // New flow: user approval sends ticket to main admin billing queue.
  ticket.status = "ApprovedByUser";

  await ticket.save();

  // Record status change
  await StatusHistory.create({
    ticket: ticketId,
    previousStatus,
    currentStatus: "ApprovedByUser",
    changedBy: req.user._id,
    changedByRole: req.user.role,
    reason: "User acknowledged issue as resolved",
  });

  // Notify engineer of closure
  if (ticket.assignedTo) {
    await Notification.create({
      user: ticket.assignedTo,
      ticket: ticketId,
      type: "status_changed",
      title: "Ticket Approved By User",
      message: `User ${req.user.name} confirmed issue is resolved`,
      triggeredBy: req.user._id,
    });
  }

  res.status(200).json({
    success: true,
    message: "Issue confirmed. Ticket moved for billing.",
    ticket,
  });
});


// ============= USER CONFIRM ISSUE RESOLVED (YES) =============
export const confirmIssueResolved = asyncHandler(async (req, res) => {
  const { ticketId } = req.params;

  const ticket = await Ticket.findById(ticketId);

  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  if (ticket.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: "Only the ticket creator can confirm",
    });
  }

  if (!isAwaitingUserConfirmation(ticket.status)) {
    return res.status(400).json({
      success: false,
      message: "Ticket is not waiting for user confirmation",
    });
  }

  const previousStatus = ticket.status;
  ticket.status = "ApprovedByUser";
  await ticket.save();

  await StatusHistory.create({
    ticket: ticketId,
    previousStatus,
    currentStatus: "ApprovedByUser",
    changedBy: req.user._id,
    changedByRole: req.user.role,
    reason: "User clicked YES - issue resolved",
  });

  if (ticket.assignedTo) {
    await Notification.create({
      user: ticket.assignedTo,
      ticket: ticketId,
      type: "status_changed",
      title: "Ticket Approved By User",
      message: `User ${req.user.name} approved the resolution`,
      triggeredBy: req.user._id,
    });
  }

  res.status(200).json({
    success: true,
    message: "Ticket approved and sent for billing",
    ticket,
  });
});

// ============= USER REOPEN TICKET (NO) =============
export const reopenTicketByUser = asyncHandler(async (req, res) => {
  const { ticketId } = req.params;
  const { comment = "" } = req.body;

  const ticket = await Ticket.findById(ticketId);

  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  if (ticket.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: "Only the ticket creator can reopen",
    });
  }

  if (!isAwaitingUserConfirmation(ticket.status)) {
    return res.status(400).json({
      success: false,
      message: "Ticket is not waiting for user confirmation",
    });
  }

  const previousStatus = ticket.status;
  ticket.status = "Reopened";
  ticket.publicComments.push({
    author: req.user._id,
    text: comment?.trim() || "User marked issue as not resolved and reopened the ticket.",
    createdAt: new Date(),
  });

  await ticket.save();

  await StatusHistory.create({
    ticket: ticketId,
    previousStatus,
    currentStatus: "Reopened",
    changedBy: req.user._id,
    changedByRole: req.user.role,
    reason: "User clicked NO - issue not resolved",
  });

  if (ticket.assignedTo) {
    await Notification.create({
      user: ticket.assignedTo,
      ticket: ticketId,
      type: "status_changed",
      title: "Ticket Reopened",
      message: `User ${req.user.name} reopened this ticket`,
      triggeredBy: req.user._id,
    });
  }

  res.status(200).json({
    success: true,
    message: "Ticket reopened and reassigned to the same engineer",
    ticket,
  });
});

// ============= USER SUBMIT PAYMENT =============
export const submitTicketPayment = asyncHandler(async (req, res) => {
  const { ticketId } = req.params;
  const { transactionId } = req.body;

  const ticket = await Ticket.findById(ticketId);

  if (!ticket) {
    if (req.file?.path) await deleteFile(req.file.path).catch(() => {});
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  if (ticket.user.toString() !== req.user._id.toString()) {
    if (req.file?.path) await deleteFile(req.file.path).catch(() => {});
    return res.status(403).json({
      success: false,
      message: "Only ticket creator can submit payment",
    });
  }

  if (ticket.billingStatus !== "Pending" || !ticket.billingAmount) {
    if (req.file?.path) await deleteFile(req.file.path).catch(() => {});
    return res.status(400).json({
      success: false,
      message: "Billing is not pending for this ticket",
    });
  }

  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "Payment screenshot is required",
    });
  }

  if (!transactionId || !String(transactionId).trim()) {
    await deleteFile(req.file.path).catch(() => {});
    return res.status(400).json({
      success: false,
      message: "Transaction ID is required",
    });
  }

  ticket.paymentScreenshot = generatePublicUrl(req.file.filename, ticketId);
  ticket.paymentDate = new Date();
  ticket.transactionId = String(transactionId).trim();
  ticket.paymentStatus = "Submitted";

  await ticket.save();

  await Notification.create({
    user: ticket.user,
    ticket: ticketId,
    type: "comment_added",
    title: "Payment Submitted",
    message: "Your payment proof has been submitted for verification",
    triggeredBy: req.user._id,
  });

  res.status(200).json({
    success: true,
    message: "Payment submitted successfully",
    ticket,
  });
});

// ============= RATE ENGINEER SATISFACTION =============
export const rateSatisfaction = asyncHandler(async (req, res) => {
  const { ticketId } = req.params;
  const { rating, feedback } = req.body;

  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({
      success: false,
      message: "Rating must be between 1 and 5",
    });
  }

  const ticket = await Ticket.findById(ticketId);

  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  if (ticket.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: "Only the ticket creator can rate",
    });
  }

  ticket.satisfaction = {
    rating,
    feedback: feedback || "",
    ratedAt: new Date(),
    ratedBy: req.user._id,
  };

  await ticket.save();

  // Update engineer's satisfaction rating
  if (ticket.assignedTo) {
    const User = (await import("../models/user.model.js")).default;
    const engineer = await User.findById(ticket.assignedTo);

    if (engineer) {
      // Recalculate rating from actual rated tickets assigned to this engineer.
      const ratingStats = await Ticket.aggregate([
        {
          $match: {
            assignedTo: engineer._id,
            "satisfaction.rating": { $exists: true, $ne: null },
          },
        },
        {
          $group: {
            _id: null,
            avgRating: { $avg: "$satisfaction.rating" },
          },
        },
      ]);

      const newAvg = Number(ratingStats[0]?.avgRating || 0);
      engineer.engineerStats.satisfactionRating = Math.round(newAvg * 100) / 100;

      await engineer.save();
    }
  }

  res.status(200).json({
    success: true,
    message: "Thank you for your feedback!",
  });
});

// ============= GET TICKET STATISTICS =============
export const getMyStatistics = asyncHandler(async (req, res) => {
  const stats = await Ticket.aggregate([
    { $match: { user: req.user._id } },
    {
      $addFields: {
        normalizedStatus: {
          $replaceAll: {
            input: {
              $replaceAll: {
                input: { $toLower: { $ifNull: ["$status", ""] } },
                find: " ",
                replacement: "",
              },
            },
            find: "_",
            replacement: "",
          },
        },
      },
    },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        open: {
          $sum: {
            $cond: [
              {
                $in: [
                  "$normalizedStatus",
                  ["open", "assigned", "reopened"],
                ],
              },
              1,
              0,
            ],
          },
        },
        assigned: {
          $sum: {
            $cond: [{ $eq: ["$normalizedStatus", "assigned"] }, 1, 0],
          },
        },
        inProgress: {
          $sum: {
            $cond: [{ $eq: ["$normalizedStatus", "inprogress"] }, 1, 0],
          },
        },
        resolved: {
          $sum: {
            $cond: [
              {
                $in: [
                  "$normalizedStatus",
                  ["resolved", "waitingforuserconfirmation", "approvedbyuser"],
                ],
              },
              1,
              0,
            ],
          },
        },
        closed: {
          $sum: {
            $cond: [{ $eq: ["$normalizedStatus", "closed"] }, 1, 0],
          },
        },
        avgResolutionTime: {
          $avg: "$metrics.resolutionTime",
        },
      },
    },
  ]);

  res.status(200).json({
    success: true,
    statistics: stats[0] || {
      total: 0,
      open: 0,
      assigned: 0,
      inProgress: 0,
      resolved: 0,
      closed: 0,
    },
  });
});

// ============= DOWNLOAD PROOF ATTACHMENT =============
export const downloadProof = asyncHandler(async (req, res) => {
  const { ticketId, proofId } = req.params;

  const ticket = await Ticket.findById(ticketId);

  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  // Verify user owns this ticket
  if (ticket.user.toString() !== req.user._id.toString() && !isBossRole(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: "Access denied",
    });
  }

  // Check if proof belongs to this ticket
  if (!ticket.proofs.includes(proofId)) {
    return res.status(404).json({
      success: false,
      message: "Proof not found for this ticket",
    });
  }

  const Proof = (await import("../models/proof.model.js")).default;
  const proof = await Proof.findById(proofId);

  if (!proof) {
    return res.status(404).json({
      success: false,
      message: "Proof not found",
    });
  }

  // Send file for download
  res.download(proof.filePath, proof.originalName, (err) => {
    if (err) {
      console.error("Download error:", err);
      res.status(500).json({
        success: false,
        message: "Error downloading file",
      });
    }
  });
});

// ============= DELETE MY TICKET =============
export const deleteMyTicket = asyncHandler(async (req, res) => {
  const { ticketId } = req.params;

  const ticket = await Ticket.findById(ticketId);

  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  // Only the ticket creator can delete their ticket
  if (ticket.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: "Only the ticket creator can delete this ticket",
    });
  }

  // Remove related proof files and documents so deleted tickets do not
  // continue to appear in admin/company proof queues.
  const relatedProofs = await Proof.find({ ticket: ticketId }).select("filePath");
  await Promise.all(
    relatedProofs.map((proof) =>
      proof.filePath ? deleteFile(proof.filePath).catch(() => {}) : Promise.resolve()
    )
  );

  await Promise.all([
    Proof.deleteMany({ ticket: ticketId }),
    StatusHistory.deleteMany({ ticket: ticketId }),
    Notification.deleteMany({ ticket: ticketId }),
  ]);

  await Ticket.findByIdAndDelete(ticketId);

  res.status(200).json({
    success: true,
    message: "Ticket deleted successfully",
  });
});
