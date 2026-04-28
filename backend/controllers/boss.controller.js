import Ticket from "../models/ticket.model.js";
import User from "../models/user.model.js";
import ClientCompany from "../models/clientCompany.model.js";
import Notification from "../models/notification.model.js";
import StatusHistory from "../models/statusHistory.model.js";
import Proof from "../models/proof.model.js";
import ServiceProvider from "../models/serviceProvider.model.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import {
  getAllowedEngineerSpecializationsForCompanyType,
  getAllowedTicketCategoriesForCompanyType,
  isAllowedCategoryForCompanyType,
  isAllowedSpecializationForCompanyType,
  getCompanyTypeForTicketCategory,
} from "../utils/companyTypeFilters.js";
import { buildTicketScopeFilterForServiceProvider } from "../utils/ticketScope.js";
import { getPreferredSpecializationsForCategory } from "../utils/categorySpecialization.js";
import { normalizeKey } from "../utils/mongoTextMatch.js";

/**
 * BOSS/SUPER ADMIN CONTROLLER
 * Actions: View all tickets, manage engineers, view analytics, close tickets permanently
 */

const isEngineerRole = (role) => ["engineer", "sp_engineer"].includes(role);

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

const isEngineerCompatibleWithCategory = (engineer, category) => {
  const requiredSpecialization = CATEGORY_TO_SPECIALIZATION[category];
  if (!requiredSpecialization) return true;

  const engineerSpec = normalizeKey(engineer?.specialization);

  const companyTypeForCategory = getCompanyTypeForTicketCategory(category);
  if (companyTypeForCategory) {
    const pool = getAllowedEngineerSpecializationsForCompanyType(companyTypeForCategory);
    if (Array.isArray(pool) && pool.map(normalizeKey).includes(engineerSpec)) return true;
  }

  const preferred = getPreferredSpecializationsForCategory(category);
  if (preferred.map(normalizeKey).includes(engineerSpec)) return true;

  return (
    engineerSpec === normalizeKey(requiredSpecialization) ||
    engineerSpec === normalizeKey("General Support")
  );
};

const getRequesterServiceProviderId = (req) =>
  req.user?.companyModel === "ServiceProvider" ? req.user.company : null;

const getServiceProviderCompanyType = async (serviceProviderId) => {
  if (!serviceProviderId) return null;
  const serviceProvider = await ServiceProvider.findById(serviceProviderId)
    .select("companyType")
    .lean();
  return serviceProvider?.companyType || null;
};

const prefixTicketScopeFilter = (scopeFilter, prefix) => {
  if (!scopeFilter || typeof scopeFilter !== "object") return {};
  if (Array.isArray(scopeFilter.$or)) {
    return {
      $or: scopeFilter.$or.map((clause) => {
        const nextClause = {};
        for (const [key, value] of Object.entries(clause)) {
          nextClause[`${prefix}.${key}`] = value;
        }
        return nextClause;
      }),
    };
  }
  return {};
};

// ============= GET ALL TICKETS =============
export const getAllTickets = asyncHandler(async (req, res) => {
  const {
    status,
    priority,
    category,
    engineer,
    user,
    sortBy = "-createdAt",
    page = 1,
    limit = 20,
  } = req.query;

  const serviceProviderId = getRequesterServiceProviderId(req);
  if (!serviceProviderId) {
    return res.status(403).json({
      success: false,
      message: "Access denied - Company scope is missing",
    });
  }

  const companyType = await getServiceProviderCompanyType(serviceProviderId);
  const allowedCategories = getAllowedTicketCategoriesForCompanyType(companyType);

  if (category && !isAllowedCategoryForCompanyType(companyType, category)) {
    return res.status(400).json({
      success: false,
      message: `Category "${category}" is not allowed for this company type (${companyType || "Unknown"}).`,
    });
  }

  const scopeFilter = await buildTicketScopeFilterForServiceProvider(serviceProviderId);
  const filter = { ...scopeFilter };

  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (category) filter.category = category;
  else filter.category = { $in: allowedCategories };
  if (engineer) filter.assignedTo = engineer;
  if (user) filter.user = user;

  const skip = (page - 1) * limit;

  const tickets = await Ticket.find(filter)
    .sort(sortBy)
    .skip(skip)
    .limit(parseInt(limit))
    .populate("user", "name email phone department")
    .populate("assignedTo", "name email specialization engineerStats")
    .populate("proofs", "originalName publicUrl isVerified createdAt")
    .select(
      "title status priority category mainCategory subCategory createdAt assignedTo user resolvedAt closedAt metrics proofs"
    );

  const total = await Ticket.countDocuments(filter);

  res.status(200).json({
    success: true,
    pagination: {
      total,
      pages: Math.ceil(total / limit),
      currentPage: parseInt(page),
      perPage: parseInt(limit),
    },
    tickets,
  });
});

// ============= GET SINGLE TICKET DETAILS =============
export const getTicketDetailsAdmin = asyncHandler(async (req, res) => {
  const { ticketId } = req.params;

  const serviceProviderId = getRequesterServiceProviderId(req);
  if (!serviceProviderId) {
    return res.status(403).json({
      success: false,
      message: "Access denied - Company scope is missing",
    });
  }

  const scopeFilter = await buildTicketScopeFilterForServiceProvider(serviceProviderId);
  const isInScope = await Ticket.exists({ _id: ticketId, ...scopeFilter });
  if (!isInScope) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  const ticket = await Ticket.findById(ticketId)
    .populate("user", "name email phone department")
    .populate("assignedTo", "name email specialization engineerStats")
    .populate("internalComments.author", "name email role")
    .populate("publicComments.author", "name email role")
    .populate("proofs")
    .populate({
      path: "assignmentHistory.engineer",
      select: "name email",
    })
    .populate({
      path: "assignmentHistory.assignedBy",
      select: "name email",
    });

  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  // Get complete status history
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
      ...ticket._doc,
      statusHistory,
      metrics: {
        ...ticket.metrics,
        resolutionTimeHours: ticket.metrics?.resolutionTime
          ? (ticket.metrics.resolutionTime / (1000 * 60 * 60)).toFixed(2)
          : 0,
      },
    },
  });
});

// ============= ASSIGN TICKET TO ENGINEER =============
export const assignTicketToEngineer = asyncHandler(async (req, res) => {
  const { ticketId } = req.params;
  const { engineerId, reason } = req.body;

  const serviceProviderId = getRequesterServiceProviderId(req);
  if (!serviceProviderId) {
    return res.status(403).json({
      success: false,
      message: "Access denied - Company scope is missing",
    });
  }

  const companyType = await getServiceProviderCompanyType(serviceProviderId);
  const allowedCategories = getAllowedTicketCategoriesForCompanyType(companyType);

  const scopeFilter = await buildTicketScopeFilterForServiceProvider(serviceProviderId);
  const isInScope = await Ticket.exists({ _id: ticketId, ...scopeFilter });
  if (!isInScope) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  const ticket = await Ticket.findById(ticketId);

  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  if (ticket.serviceProvider && String(ticket.serviceProvider) !== String(serviceProviderId)) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  const ticketCategory = ticket?.subCategory || ticket?.category;
  if (!allowedCategories.includes(ticketCategory)) {
    return res.status(400).json({
      success: false,
      message: `Ticket category "${ticketCategory}" is not allowed for this company type (${companyType || "Unknown"}).`,
    });
  }

  const engineer = await User.findById(engineerId);

  if (!engineer || !isEngineerRole(engineer.role)) {
    return res.status(404).json({
      success: false,
      message: "Engineer not found",
    });
  }

  if (
    String(engineer.company || "") !== String(serviceProviderId) ||
    String(engineer.companyModel || "") !== "ServiceProvider"
  ) {
    return res.status(403).json({
      success: false,
      message: "Engineer does not belong to your company",
    });
  }

  if (!isAllowedSpecializationForCompanyType(companyType, engineer.specialization)) {
    return res.status(400).json({
      success: false,
      message: `Engineer specialization "${engineer.specialization}" is not allowed for this company type (${companyType || "Unknown"}).`,
    });
  }

  if (engineer.engineerStats?.isAvailable === false) {
    return res.status(400).json({
      success: false,
      message: "Selected engineer is currently unavailable",
    });
  }

  const ticketCategoryForEngineer = ticket?.subCategory || ticket?.category;
  if (!isEngineerCompatibleWithCategory(engineer, ticketCategoryForEngineer)) {
    return res.status(400).json({
      success: false,
      message: `Ticket category "${ticketCategoryForEngineer}" should be assigned to ${CATEGORY_TO_SPECIALIZATION[ticketCategoryForEngineer]} or General Support engineer`,
    });
  }

  // Record previous assignment if exists
  if (ticket.assignedTo) {
    ticket.assignmentHistory.push({
      engineer: ticket.assignedTo,
      assignedAt: new Date(ticket.updatedAt),
      assignedBy: req.user._id,
      unassignedAt: new Date(),
      unassignReason: "Reassigned by boss",
    });
  }

  // Update ticket
  ticket.assignedTo = engineerId;
  ticket.status = "Assigned";
  if (!ticket.serviceProvider) {
    ticket.serviceProvider = serviceProviderId;
  }

  // Calculate time to assign
  const timeToAssign = new Date() - new Date(ticket.createdAt);
  ticket.metrics = {
    ...ticket.metrics,
    timeToAssign,
  };

  await ticket.save();

  // Update engineer's assigned tickets
  engineer.assignedTickets.push(ticketId);
  engineer.engineerStats.totalTicketsAssigned += 1;
  await engineer.save();

  // Record status change
  await StatusHistory.create({
    ticket: ticketId,
    previousStatus: ticket.status === "Assigned" ? "Assigned" : "Open",
    currentStatus: "Assigned",
    changedBy: req.user._id,
      changedByRole: req.user.role,
    reason: reason || `Assigned to ${engineer.name}`,
  });

  // Notify engineer
  await Notification.create({
    user: engineerId,
    ticket: ticketId,
    type: "ticket_assigned",
    title: "New Ticket Assigned",
    message: `Ticket #${ticketId}: ${ticket.title} has been assigned to you`,
    triggeredBy: req.user._id,
  });

  res.status(200).json({
    success: true,
    message: "Ticket assigned successfully",
    ticket,
  });
});

// ============= PERMANENTLY CLOSE TICKET =============
export const closeTicketPermanently = asyncHandler(async (req, res) => {
  const { ticketId } = req.params;
  const { closureReason } = req.body;

  const serviceProviderId = getRequesterServiceProviderId(req);
  if (!serviceProviderId) {
    return res.status(403).json({
      success: false,
      message: "Access denied - Company scope is missing",
    });
  }

  const scopeFilter = await buildTicketScopeFilterForServiceProvider(serviceProviderId);
  const isInScope = await Ticket.exists({ _id: ticketId, ...scopeFilter });
  if (!isInScope) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  const ticket = await Ticket.findById(ticketId);

  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  const previousStatus = ticket.status;

  ticket.status = "Closed";
  ticket.closedAt = new Date();
  if (!ticket.serviceProvider) {
    ticket.serviceProvider = serviceProviderId;
  }

  await ticket.save();

  // Record status change
  await StatusHistory.create({
    ticket: ticketId,
    previousStatus,
    currentStatus: "Closed",
    changedBy: req.user._id,
    changedByRole: "boss",
    reason: closureReason || "Closed by boss",
  });

  // Notify all involved parties
  const recipients = [ticket.user._id];
  if (ticket.assignedTo) recipients.push(ticket.assignedTo);

  await Promise.all(
    recipients.map((userId) =>
      Notification.create({
        user: userId,
        ticket: ticketId,
        type: "ticket_closed",
        title: "Ticket Closed",
        message: `Ticket #${ticketId} has been permanently closed by boss`,
        triggeredBy: req.user._id,
      })
    )
  );

  res.status(200).json({
    success: true,
    message: "Ticket closed permanently",
    ticket,
  });
});

// ============= GET ALL ENGINEERS =============
export const getAllEngineers = asyncHandler(async (req, res) => {
  const { specialization, isAvailable } = req.query;

  const serviceProviderId = getRequesterServiceProviderId(req);
  if (!serviceProviderId) {
    return res.status(403).json({
      success: false,
      message: "Access denied - Company scope is missing",
    });
  }

  const companyType = await getServiceProviderCompanyType(serviceProviderId);
  const allowedSpecializations = getAllowedEngineerSpecializationsForCompanyType(companyType);

  if (specialization && !isAllowedSpecializationForCompanyType(companyType, specialization)) {
    return res.status(400).json({
      success: false,
      message: `Specialization "${specialization}" is not allowed for this company type (${companyType || "Unknown"}).`,
    });
  }

  const filter = {
    company: serviceProviderId,
    companyModel: "ServiceProvider",
    role: { $in: ["engineer", "sp_engineer"] },
    isActive: true,
    specialization: { $in: allowedSpecializations },
  };

  if (specialization) {
    filter.specialization = specialization;
  }

  if (isAvailable !== undefined) {
    filter["engineerStats.isAvailable"] = isAvailable === "true";
  }

  const engineers = await User.find(filter).select(
    "name email specialization engineerStats department phone"
  );

  const engineersWithStats = engineers.map((eng) => ({
    _id: eng._id,
    name: eng.name,
    email: eng.email,
    specialization: eng.specialization,
    department: eng.department,
    phone: eng.phone,
    stats: eng.engineerStats,
  }));

  res.status(200).json({
    success: true,
    count: engineers.length,
    engineers: engineersWithStats,
  });
});

// ============= DELETE (DEACTIVATE) ENGINEER =============
export const deleteEngineer = asyncHandler(async (req, res) => {
  const { engineerId } = req.params;

  const serviceProviderId = getRequesterServiceProviderId(req);
  if (!serviceProviderId) {
    return res.status(403).json({
      success: false,
      message: "Access denied - Company scope is missing",
    });
  }

  const engineer = await User.findById(engineerId);
  if (!engineer || !isEngineerRole(engineer.role)) {
    return res.status(404).json({
      success: false,
      message: "Engineer not found",
    });
  }

  if (
    String(engineer.company || "") !== String(serviceProviderId) ||
    String(engineer.companyModel || "") !== "ServiceProvider"
  ) {
    return res.status(403).json({
      success: false,
      message: "Engineer does not belong to your company",
    });
  }

  if (engineer.isActive === false) {
    return res.status(200).json({
      success: true,
      message: "Engineer already deleted",
    });
  }

  const hasActiveAssignments = await Ticket.exists({
    assignedTo: engineer._id,
    status: { $ne: "Closed" },
  });

  if (hasActiveAssignments) {
    return res.status(400).json({
      success: false,
      message: "Cannot delete engineer while tickets are assigned",
    });
  }

  engineer.isActive = false;
  if (engineer.engineerStats) {
    engineer.engineerStats.isAvailable = false;
  }

  await engineer.save();

  return res.status(200).json({
    success: true,
    message: "Engineer deleted successfully",
  });
});

// ============= GET ENGINEER PERFORMANCE =============
export const getEngineerPerformance = asyncHandler(async (req, res) => {
  const { engineerId } = req.params;

  const serviceProviderId = getRequesterServiceProviderId(req);
  if (!serviceProviderId) {
    return res.status(403).json({
      success: false,
      message: "Access denied - Company scope is missing",
    });
  }

  const engineer = await User.findById(engineerId);

  if (!engineer || !isEngineerRole(engineer.role)) {
    return res.status(404).json({
      success: false,
      message: "Engineer not found",
    });
  }

  if (
    String(engineer.company || "") !== String(serviceProviderId) ||
    String(engineer.companyModel || "") !== "ServiceProvider"
  ) {
    return res.status(403).json({
      success: false,
      message: "Engineer does not belong to your company",
    });
  }

  // Get ticket statistics
  const stats = await Ticket.aggregate([
    {
      $match: {
        assignedTo: engineer._id,
        $or: [{ serviceProvider: serviceProviderId }, { serviceProvider: null }],
      },
    },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        assigned: {
          $sum: {
            $cond: [{ $eq: ["$status", "Assigned"] }, 1, 0],
          },
        },
        inProgress: {
          $sum: {
            $cond: [{ $eq: ["$status", "In Progress"] }, 1, 0],
          },
        },
        resolved: {
          $sum: {
            $cond: [{ $eq: ["$status", "Resolved"] }, 1, 0],
          },
        },
        closed: {
          $sum: {
            $cond: [{ $eq: ["$status", "Closed"] }, 1, 0],
          },
        },
        avgResolutionTime: {
          $avg: "$metrics.resolutionTime",
        },
      },
    },
  ]);

  // Get satisfaction ratings
  const ratings = await Ticket.aggregate([
    {
      $match: {
        assignedTo: engineer._id,
        $or: [{ serviceProvider: serviceProviderId }, { serviceProvider: null }],
        "satisfaction.rating": { $exists: true },
      },
    },
    {
      $group: {
        _id: null,
        averageRating: { $avg: "$satisfaction.rating" },
        totalRatings: { $sum: 1 },
      },
    },
  ]);

  res.status(200).json({
    success: true,
    engineer: {
      _id: engineer._id,
      name: engineer.name,
      email: engineer.email,
      specialization: engineer.specialization,
      stats: engineer.engineerStats,
      ticketBreakdown: stats[0] || {},
      satisfactionMetrics: ratings[0] || { averageRating: 0, totalRatings: 0 },
    },
  });
});

// ============= TOGGLE ENGINEER AVAILABILITY =============
export const toggleEngineerAvailability = asyncHandler(async (req, res) => {
  const { engineerId } = req.params;

  const serviceProviderId = getRequesterServiceProviderId(req);
  if (!serviceProviderId) {
    return res.status(403).json({
      success: false,
      message: "Access denied - Company scope is missing",
    });
  }

  const engineer = await User.findById(engineerId);

  if (!engineer || !isEngineerRole(engineer.role)) {
    return res.status(404).json({
      success: false,
      message: "Engineer not found",
    });
  }

  if (
    String(engineer.company || "") !== String(serviceProviderId) ||
    String(engineer.companyModel || "") !== "ServiceProvider"
  ) {
    return res.status(403).json({
      success: false,
      message: "Engineer does not belong to your company",
    });
  }

  engineer.engineerStats = engineer.engineerStats || {};
  if (typeof engineer.engineerStats.isAvailable !== "boolean") {
    engineer.engineerStats.isAvailable = true;
  }
  engineer.engineerStats.isAvailable = !engineer.engineerStats.isAvailable;
  await engineer.save();

  res.status(200).json({
    success: true,
    message: `Engineer ${engineer.engineerStats.isAvailable ? "marked as available" : "marked as unavailable"}`,
    engineer,
  });
});

// ============= DASHBOARD STATISTICS =============
export const getDashboardStatistics = asyncHandler(async (req, res) => {
  const serviceProviderId = getRequesterServiceProviderId(req);
  if (!serviceProviderId) {
    return res.status(403).json({
      success: false,
      message: "Access denied - Company scope is missing",
    });
  }

  const companyType = await getServiceProviderCompanyType(serviceProviderId);
  const allowedCategories = getAllowedTicketCategoriesForCompanyType(companyType);
  const allowedSpecializations = getAllowedEngineerSpecializationsForCompanyType(companyType);

  const scopeFilter = await buildTicketScopeFilterForServiceProvider(serviceProviderId);
  const scopedTicketMatch = { ...scopeFilter, category: { $in: allowedCategories } };

  // Overall ticket statistics
  const ticketStats = await Ticket.aggregate([
    { $match: scopedTicketMatch },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        open: {
          $sum: {
            $cond: [{ $eq: ["$status", "Open"] }, 1, 0],
          },
        },
        assigned: {
          $sum: {
            $cond: [{ $eq: ["$status", "Assigned"] }, 1, 0],
          },
        },
        inProgress: {
          $sum: {
            $cond: [{ $eq: ["$status", "In Progress"] }, 1, 0],
          },
        },
        resolved: {
          $sum: {
            $cond: [{ $eq: ["$status", "Resolved"] }, 1, 0],
          },
        },
        closed: {
          $sum: {
            $cond: [{ $eq: ["$status", "Closed"] }, 1, 0],
          },
        },
      },
    },
  ]);

  // Priority distribution
  const priorityStats = await Ticket.aggregate([
    { $match: scopedTicketMatch },
    {
      $group: {
        _id: "$priority",
        count: { $sum: 1 },
      },
    },
  ]);

  // Category distribution
  const categoryStats = await Ticket.aggregate([
    { $match: scopedTicketMatch },
    {
      $group: {
        _id: "$category",
        count: { $sum: 1 },
      },
    },
  ]);

  // Engineer performance ranking
  const engineerRanking = await User.aggregate([
    {
      $match: {
        company: serviceProviderId,
        companyModel: "ServiceProvider",
        role: { $in: ["engineer", "sp_engineer"] },
        isActive: true,
        specialization: { $in: allowedSpecializations },
      },
    },
    {
      $project: {
        name: 1,
        email: 1,
        specialization: 1,
        stats: "$engineerStats",
      },
    },
    { $sort: { "stats.ticketsResolved": -1 } },
    { $limit: 10 },
  ]);

  // Average resolution time
  const avgResolutionTime = await Ticket.aggregate([
    {
      $match: {
        ...scopedTicketMatch,
        "metrics.resolutionTime": { $exists: true },
      },
    },
    {
      $group: {
        _id: null,
        avgTime: { $avg: "$metrics.resolutionTime" },
      },
    },
  ]);

  // User count
  const clientCompanies = await ClientCompany.find({
    serviceProvider: serviceProviderId,
    isActive: true,
  }).select("_id");
  const clientCompanyIds = clientCompanies.map((company) => company._id);

  const [userCount, engineerCount] = await Promise.all([
    clientCompanyIds.length
      ? User.countDocuments({
          companyModel: "ClientCompany",
          company: { $in: clientCompanyIds },
          isActive: true,
        })
      : 0,
    User.countDocuments({
      company: serviceProviderId,
      companyModel: "ServiceProvider",
      role: { $in: ["engineer", "sp_engineer"] },
      isActive: true,
      specialization: { $in: allowedSpecializations },
    }),
  ]);

  res.status(200).json({
    success: true,
    statistics: {
      tickets: ticketStats[0] || {},
      priority: priorityStats,
      category: categoryStats,
      users: {
        total: userCount,
        engineers: engineerCount,
      },
      engineerRanking,
      avgResolutionTimeMs: avgResolutionTime[0]?.avgTime || 0,
      avgResolutionTimeHours:
        avgResolutionTime[0]?.avgTime / (1000 * 60 * 60) || 0,
    },
  });
});

// ============= VERIFY PROOF =============
export const verifyProof = asyncHandler(async (req, res) => {
  const { proofId } = req.params;
  const { verificationNotes } = req.body;

  const serviceProviderId = getRequesterServiceProviderId(req);
  if (!serviceProviderId) {
    return res.status(403).json({
      success: false,
      message: "Access denied - Company scope is missing",
    });
  }

  const proof = await Proof.findById(proofId);

  if (!proof) {
    return res.status(404).json({
      success: false,
      message: "Proof not found",
    });
  }

  const scopeFilter = await buildTicketScopeFilterForServiceProvider(serviceProviderId);
  const isTicketInScope = await Ticket.exists({ _id: proof.ticket, ...scopeFilter });
  if (!isTicketInScope) {
    return res.status(404).json({
      success: false,
      message: "Proof not found",
    });
  }

  proof.isVerified = true;
  proof.verifiedBy = req.user._id;
  proof.verificationNotes = verificationNotes || "";

  await proof.save();

  // Notify engineer
  const ticket = await Ticket.findById(proof.ticket);
  if (ticket) {
    await Notification.create({
      user: proof.uploadedBy,
      ticket: proof.ticket,
      type: "proof_uploaded",
      title: "Proof Verified",
      message: "Your uploaded proof has been verified by the boss",
      triggeredBy: req.user._id,
    });
  }

  res.status(200).json({
    success: true,
    message: "Proof verified successfully",
    proof,
  });
});

// ============= BILLING LIST =============
export const getBillingTickets = asyncHandler(async (req, res) => {
  const { status = "all", page = 1, limit = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const serviceProviderId = getRequesterServiceProviderId(req);
  if (!serviceProviderId) {
    return res.status(403).json({
      success: false,
      message: "Access denied - Company scope is missing",
    });
  }

  const scopeFilter = await buildTicketScopeFilterForServiceProvider(serviceProviderId);
  const filter = { ...scopeFilter, "invoice.issued": true };
  if (status === "paid") {
    filter["invoice.paidAt"] = { $ne: null };
  } else if (status === "unpaid") {
    filter["invoice.paidAt"] = null;
  }

  const [tickets, total] = await Promise.all([
    Ticket.find(filter)
      .sort("-invoice.issuedAt")
      .skip(skip)
      .limit(Number(limit))
      .populate("user", "name email")
      .populate("assignedTo", "name email")
      .select("title status invoice user assignedTo createdAt"),
    Ticket.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    pagination: {
      total,
      pages: Math.ceil(total / Number(limit)),
      currentPage: Number(page),
      perPage: Number(limit),
    },
    billing: tickets.map((ticket) => ({
      _id: ticket._id,
      title: ticket.title,
      ticketStatus: ticket.status,
      user: ticket.user,
      assignedTo: ticket.assignedTo,
      createdAt: ticket.createdAt,
      invoice: {
        ...ticket.invoice,
        status: ticket.invoice?.paidAt ? "Paid" : "Unpaid",
      },
    })),
  });
});

// ============= ISSUE/UPDATE TICKET INVOICE =============
export const issueTicketInvoice = asyncHandler(async (req, res) => {
  const { ticketId } = req.params;
  const { amount, notes = "", invoiceNumber } = req.body;

  if (amount === undefined || Number(amount) <= 0) {
    return res.status(400).json({
      success: false,
      message: "A valid invoice amount is required",
    });
  }

  const serviceProviderId = getRequesterServiceProviderId(req);
  if (!serviceProviderId) {
    return res.status(403).json({
      success: false,
      message: "Access denied - Company scope is missing",
    });
  }

  const scopeFilter = await buildTicketScopeFilterForServiceProvider(serviceProviderId);
  const isInScope = await Ticket.exists({ _id: ticketId, ...scopeFilter });
  if (!isInScope) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  const ticket = await Ticket.findById(ticketId);
  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }
  if (!ticket.serviceProvider) {
    ticket.serviceProvider = serviceProviderId;
  }

  const generatedInvoiceNumber = invoiceNumber?.trim()
    ? invoiceNumber.trim()
    : `INV-${Date.now()}`;

  ticket.invoice = {
    ...ticket.invoice,
    invoiceNumber: generatedInvoiceNumber,
    amount: Number(amount),
    issued: true,
    issuedAt: new Date(),
    issuedBy: req.user._id,
    notes: notes?.trim() || "",
    paidAt: ticket.invoice?.paidAt || null,
    paymentMethod: ticket.invoice?.paymentMethod || "",
  };

  await ticket.save();

  await Notification.create({
    user: ticket.user,
    ticket: ticket._id,
    type: "comment_added",
    title: "Invoice Issued",
    message: `Invoice ${generatedInvoiceNumber} has been issued for your ticket`,
    triggeredBy: req.user._id,
  });

  res.status(200).json({
    success: true,
    message: "Invoice issued successfully",
    ticketId: ticket._id,
    invoice: {
      ...ticket.invoice,
      status: ticket.invoice?.paidAt ? "Paid" : "Unpaid",
    },
  });
});

// ============= MARK INVOICE AS PAID + CLOSE PROCESS =============
export const markInvoicePaid = asyncHandler(async (req, res) => {
  const { ticketId } = req.params;
  const { paymentMethod = "Online", paymentProof = "" } = req.body;

  const serviceProviderId = getRequesterServiceProviderId(req);
  if (!serviceProviderId) {
    return res.status(403).json({
      success: false,
      message: "Access denied - Company scope is missing",
    });
  }

  const scopeFilter = await buildTicketScopeFilterForServiceProvider(serviceProviderId);
  const isInScope = await Ticket.exists({ _id: ticketId, ...scopeFilter });
  if (!isInScope) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  const ticket = await Ticket.findById(ticketId);
  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }
  if (!ticket.serviceProvider) {
    ticket.serviceProvider = serviceProviderId;
  }

  if (!ticket.invoice?.issued) {
    return res.status(400).json({
      success: false,
      message: "Invoice is not issued for this ticket",
    });
  }

  if (ticket.invoice?.paidAt) {
    return res.status(400).json({
      success: false,
      message: "Invoice already marked as paid",
    });
  }

  const previousStatus = ticket.status;
  const previousNotes = ticket.invoice?.notes || "";
  const paymentAuditLine = paymentProof?.trim()
    ? `\nPayment proof: ${paymentProof.trim()}`
    : "";

  ticket.invoice.paidAt = new Date();
  ticket.invoice.paymentMethod = paymentMethod;
  ticket.invoice.notes = `${previousNotes}${paymentAuditLine}`.trim();

  // Close process in admin panel after payment confirmation.
  ticket.status = "Closed";
  ticket.closedAt = ticket.closedAt || new Date();
  await ticket.save();

  await StatusHistory.create({
    ticket: ticketId,
    previousStatus,
    currentStatus: "Closed",
    changedBy: req.user._id,
    changedByRole: req.user.role,
    reason: "Closed after payment confirmation",
  });

  await Notification.create({
    user: ticket.user,
    ticket: ticket._id,
    type: "ticket_closed",
    title: "Payment Confirmed",
    message: "Your payment is confirmed and ticket process is closed",
    triggeredBy: req.user._id,
  });

  if (ticket.assignedTo) {
    await Notification.create({
      user: ticket.assignedTo,
      ticket: ticket._id,
      type: "ticket_closed",
      title: "Ticket Closed After Payment",
      message: "Ticket process has been closed after payment confirmation",
      triggeredBy: req.user._id,
    });
  }

  res.status(200).json({
    success: true,
    message: "Payment confirmed and process closed",
    ticketId: ticket._id,
    invoice: {
      ...ticket.invoice,
      status: "Paid",
    },
    ticketStatus: ticket.status,
  });
});

// ============= ENGINEER PROOF QUEUE =============
export const getProofQueue = asyncHandler(async (req, res) => {
  const { verification = "all", page = 1, limit = 20 } = req.query;
  const pageNumber = Number(page);
  const limitNumber = Number(limit);
  const skip = (pageNumber - 1) * limitNumber;

  const serviceProviderId = getRequesterServiceProviderId(req);
  if (!serviceProviderId) {
    return res.status(403).json({
      success: false,
      message: "Access denied - Company scope is missing",
    });
  }

  const filter = {};
  if (verification === "pending") filter.isVerified = false;
  if (verification === "verified") filter.isVerified = true;

  const ticketScope = await buildTicketScopeFilterForServiceProvider(serviceProviderId);
  const ticketDocScopeMatch = prefixTicketScopeFilter(ticketScope, "ticketDoc");

  const commonPipeline = [
    { $match: filter },
    {
      $lookup: {
        from: "tickets",
        localField: "ticket",
        foreignField: "_id",
        as: "ticketDoc",
      },
    },
    { $unwind: "$ticketDoc" },
    ...(ticketDocScopeMatch.$or ? [{ $match: ticketDocScopeMatch }] : []),
  ];

  const [proofs, totalResult] = await Promise.all([
    Proof.aggregate([
      ...commonPipeline,
      { $sort: { createdAt: -1 } },
      { $skip: skip },
      { $limit: limitNumber },
      {
        $lookup: {
          from: "users",
          localField: "uploadedBy",
          foreignField: "_id",
          as: "uploadedByDoc",
        },
      },
      {
        $unwind: {
          path: "$uploadedByDoc",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "verifiedBy",
          foreignField: "_id",
          as: "verifiedByDoc",
        },
      },
      {
        $unwind: {
          path: "$verifiedByDoc",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          _id: 1,
          ticket: {
            _id: "$ticketDoc._id",
            title: "$ticketDoc.title",
            status: "$ticketDoc.status",
          },
          uploadedBy: {
            _id: "$uploadedByDoc._id",
            name: "$uploadedByDoc.name",
            email: "$uploadedByDoc.email",
          },
          verifiedBy: {
            _id: "$verifiedByDoc._id",
            name: "$verifiedByDoc.name",
            email: "$verifiedByDoc.email",
          },
          filename: 1,
          originalName: 1,
          publicUrl: 1,
          isVerified: 1,
          verificationNotes: 1,
          fileType: 1,
          createdAt: 1,
          updatedAt: 1,
        },
      },
    ]),
    Proof.aggregate([...commonPipeline, { $count: "total" }]),
  ]);

  const total = totalResult[0]?.total || 0;

  res.status(200).json({
    success: true,
    pagination: {
      total,
      pages: Math.ceil(total / limitNumber),
      currentPage: pageNumber,
      perPage: limitNumber,
    },
    proofs,
  });
});

// ============= REPORT OVERVIEW =============
export const getReportOverview = asyncHandler(async (req, res) => {
  const serviceProviderId = getRequesterServiceProviderId(req);
  if (!serviceProviderId) {
    return res.status(403).json({
      success: false,
      message: "Access denied - Company scope is missing",
    });
  }

  const companyType = await getServiceProviderCompanyType(serviceProviderId);
  const allowedCategories = getAllowedTicketCategoriesForCompanyType(companyType);
  const scopeFilter = await buildTicketScopeFilterForServiceProvider(serviceProviderId);
  const scopedMatch = { ...scopeFilter, category: { $in: allowedCategories } };
  const ticketDocScopeMatch = prefixTicketScopeFilter(scopeFilter, "ticketDoc");

  const [ticketStats, paidRevenue, pendingRevenue, proofStats, monthlyBilling] =
    await Promise.all([
      Ticket.aggregate([
        { $match: scopedMatch },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            open: { $sum: { $cond: [{ $eq: ["$status", "Open"] }, 1, 0] } },
            assigned: { $sum: { $cond: [{ $eq: ["$status", "Assigned"] }, 1, 0] } },
            inProgress: {
              $sum: { $cond: [{ $eq: ["$status", "In Progress"] }, 1, 0] },
            },
            resolved: { $sum: { $cond: [{ $eq: ["$status", "Resolved"] }, 1, 0] } },
            closed: { $sum: { $cond: [{ $eq: ["$status", "Closed"] }, 1, 0] } },
          },
        },
      ]),
      Ticket.aggregate([
        {
          $match: {
            ...scopedMatch,
            "invoice.issued": true,
            "invoice.paidAt": { $ne: null },
          },
        },
        { $group: { _id: null, totalPaid: { $sum: "$invoice.amount" } } },
      ]),
      Ticket.aggregate([
        { $match: { ...scopedMatch, "invoice.issued": true, "invoice.paidAt": null } },
        { $group: { _id: null, totalPending: { $sum: "$invoice.amount" } } },
      ]),
      Proof.aggregate([
        {
          $lookup: {
            from: "tickets",
            localField: "ticket",
            foreignField: "_id",
            as: "ticketDoc",
          },
        },
        { $unwind: "$ticketDoc" },
        ...(ticketDocScopeMatch.$or ? [{ $match: ticketDocScopeMatch }] : []),
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            verified: { $sum: { $cond: ["$isVerified", 1, 0] } },
            pending: { $sum: { $cond: ["$isVerified", 0, 1] } },
          },
        },
      ]),
      Ticket.aggregate([
        { $match: { ...scopedMatch, "invoice.paidAt": { $ne: null } } },
        {
          $group: {
            _id: {
              year: { $year: "$invoice.paidAt" },
              month: { $month: "$invoice.paidAt" },
            },
            amount: { $sum: "$invoice.amount" },
            count: { $sum: 1 },
          },
        },
        { $sort: { "_id.year": -1, "_id.month": -1 } },
        { $limit: 12 },
      ]),
    ]);

  res.status(200).json({
    success: true,
    report: {
      tickets: ticketStats[0] || {
        total: 0,
        open: 0,
        assigned: 0,
        inProgress: 0,
        resolved: 0,
        closed: 0,
      },
      billing: {
        paidRevenue: paidRevenue[0]?.totalPaid || 0,
        pendingRevenue: pendingRevenue[0]?.totalPending || 0,
      },
      proofs: proofStats[0] || {
        total: 0,
        verified: 0,
        pending: 0,
      },
      monthlyBilling,
    },
  });
});

// ============= ADD PUBLIC COMMENT AS ADMIN =============
export const addPublicCommentAdmin = asyncHandler(async (req, res) => {
  const { ticketId } = req.params;
  const { text } = req.body;

  if (!text || text.trim() === "") {
    return res.status(400).json({
      success: false,
      message: "Comment text is required",
    });
  }

  const serviceProviderId = getRequesterServiceProviderId(req);
  if (!serviceProviderId) {
    return res.status(403).json({
      success: false,
      message: "Access denied - Company scope is missing",
    });
  }

  const scopeFilter = await buildTicketScopeFilterForServiceProvider(serviceProviderId);
  const isInScope = await Ticket.exists({ _id: ticketId, ...scopeFilter });
  if (!isInScope) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  const ticket = await Ticket.findById(ticketId);

  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  if (!ticket.serviceProvider) {
    ticket.serviceProvider = serviceProviderId;
  }

  // Add comment
  ticket.publicComments.push({
    author: req.user._id,
    text: text.trim(),
    createdAt: new Date(),
  });

  await ticket.save();

  // Notify user
  await Notification.create({
    user: ticket.user,
    ticket: ticketId,
    type: "comment_added",
    title: "New Comment from Admin",
    message: `Boss ${req.user.name} commented on your ticket`,
    triggeredBy: req.user._id,
  });

  // Notify engineer if assigned
  if (ticket.assignedTo) {
    await Notification.create({
      user: ticket.assignedTo,
      ticket: ticketId,
      type: "comment_added",
      title: "New Comment from Boss",
      message: `Boss commented on ticket #${ticketId}`,
      triggeredBy: req.user._id,
    });
  }

  res.status(201).json({
    success: true,
    message: "Comment added successfully",
    comment: ticket.publicComments[ticket.publicComments.length - 1],
  });
});
