import Ticket from "../models/ticket.model.js";
import User from "../models/user.model.js";
import Notification from "../models/notification.model.js";
import StatusHistory from "../models/statusHistory.model.js";
import Proof from "../models/proof.model.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { deleteFile, getFileType, generatePublicUrl } from "../middleware/fileUpload.js";
import {
  getAllowedEngineerSpecializationsForCompanyType,
  getCompanyTypeForTicketCategory,
} from "../utils/companyTypeFilters.js";
import { getPreferredSpecializationsForCategory } from "../utils/categorySpecialization.js";
import { buildExactInsensitiveRegex, normalizeKey } from "../utils/mongoTextMatch.js";

/**
 * ENGINEER CONTROLLER
 * Actions: View assigned tickets, update status, upload proofs, add internal comments
 */

const isEngineerRole = (role) => ["engineer", "sp_engineer"].includes(role);
const isBossRole = (role) => ["boss", "sp_admin", "sp_manager"].includes(role);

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

const findCompatibleEngineerForTicket = async (ticket, excludeEngineerId, company, companyModel) => {
  const ticketCategory = ticket?.subCategory || ticket?.category;
  const requiredSpecialization = CATEGORY_TO_SPECIALIZATION[ticketCategory];
  if (!requiredSpecialization) return null;

  const preferredSpecializations = getPreferredSpecializationsForCategory(ticketCategory);
  const companyTypeForCategory = getCompanyTypeForTicketCategory(ticketCategory);
  const pool =
    companyTypeForCategory
      ? getAllowedEngineerSpecializationsForCompanyType(companyTypeForCategory)
      : null;

  const baseFilter = {
    _id: { $ne: excludeEngineerId },
    company,
    companyModel,
    role: { $in: ["sp_engineer", "engineer", "Engineer"] },
    isActive: true,
    "engineerStats.isAvailable": { $ne: false },
  };

  if (preferredSpecializations.length) {
    for (const specialization of preferredSpecializations) {
      const pattern = buildExactInsensitiveRegex(specialization);
      const match = await User.findOne({
        ...baseFilter,
        specialization: pattern || specialization,
      }).sort({ "engineerStats.totalTicketsAssigned": 1, createdAt: 1 });
      if (match) return match;
    }
  }

  const requiredPattern = buildExactInsensitiveRegex(requiredSpecialization);
  const exact = await User.findOne({
    ...baseFilter,
    specialization: requiredPattern || requiredSpecialization,
  }).sort({ "engineerStats.totalTicketsAssigned": 1, createdAt: 1 });
  if (exact) return exact;

  if (Array.isArray(pool) && pool.length) {
    const poolOr = pool
      .map(buildExactInsensitiveRegex)
      .filter(Boolean)
      .map((pattern) => ({ specialization: pattern }));
    const poolMatch = await User.findOne({
      ...baseFilter,
      ...(poolOr.length ? { $or: poolOr } : { specialization: { $in: pool } }),
    }).sort({ "engineerStats.totalTicketsAssigned": 1, createdAt: 1 });
    if (poolMatch) return poolMatch;
  }

  return User.findOne({
    ...baseFilter,
    specialization: buildExactInsensitiveRegex("General Support") || "General Support",
  }).sort({ "engineerStats.totalTicketsAssigned": 1, createdAt: 1 });
};

const autoReassignIncompatibleTickets = async (engineerUser) => {
  if (!engineerUser?._id) return;

  const categoryList = Object.keys(CATEGORY_TO_SPECIALIZATION).filter(
    (category) => !isEngineerCompatibleWithCategory(engineerUser, category)
  );

  if (!categoryList.length) return;

  const mismatchedTickets = await Ticket.find({
    assignedTo: engineerUser._id,
    category: { $in: categoryList },
  });

  for (const ticket of mismatchedTickets) {
    const replacement = await findCompatibleEngineerForTicket(
      ticket,
      engineerUser._id,
      engineerUser.company,
      engineerUser.companyModel
    );

    if (!replacement) continue;

    const previousStatus = ticket.status;

    ticket.assignmentHistory.push({
      engineer: ticket.assignedTo,
      assignedAt: new Date(ticket.updatedAt || ticket.createdAt),
      assignedBy: null,
      unassignedAt: new Date(),
      unassignReason: "Auto-reassigned due to specialization mismatch",
    });
    ticket.assignedTo = replacement._id;
    if (ticket.status === "Open") ticket.status = "Assigned";
    await ticket.save();

    await User.findByIdAndUpdate(replacement._id, {
      $addToSet: { assignedTickets: ticket._id },
      $inc: { "engineerStats.totalTicketsAssigned": 1 },
    });

    await User.findByIdAndUpdate(engineerUser._id, {
      $pull: { assignedTickets: ticket._id },
    });
    await User.updateOne(
      { _id: engineerUser._id, "engineerStats.totalTicketsAssigned": { $gt: 0 } },
      { $inc: { "engineerStats.totalTicketsAssigned": -1 } }
    );

    await StatusHistory.create({
      ticket: ticket._id,
      previousStatus,
      currentStatus: ticket.status,
      changedBy: replacement._id,
      changedByRole: replacement.role,
      reason: `Auto-reassigned to ${replacement.name} (specialization match)`,
    });

    await Notification.insertMany([
      {
        user: replacement._id,
        ticket: ticket._id,
        type: "ticket_assigned",
        title: "Ticket Reassigned to You",
        message: `Ticket "${ticket.title}" was auto-assigned based on specialization`,
      },
      {
        user: engineerUser._id,
        ticket: ticket._id,
        type: "ticket_assigned",
        title: "Ticket Reassigned",
        message: `Ticket "${ticket.title}" moved to ${replacement.name} due to specialization`,
      },
    ]);
  }
};

// ============= GET ASSIGNED TICKETS =============
export const getAssignedTickets = asyncHandler(async (req, res) => {
  const { status, priority, sortBy = "-createdAt" } = req.query;

  const engineerUser = await User.findById(req.user._id).select(
    "name role specialization company companyModel"
  );
  await autoReassignIncompatibleTickets(engineerUser);

  const filter = { assignedTo: req.user._id };

  if (status) filter.status = status;
  if (priority) filter.priority = priority;

  const tickets = await Ticket.find(filter)
    .sort(sortBy)
    .populate("user", "name email phone")
    .populate("assignedTo", "name email specialization")
    .select(
      "title status priority category mainCategory subCategory createdAt assignedTo startedAt resolvedAt user satisfaction"
    );

  res.status(200).json({
    success: true,
    count: tickets.length,
    tickets,
  });
});

// ============= GET TICKET DETAILS (Engineer View) =============
export const getAssignedTicketDetails = asyncHandler(async (req, res) => {
  const { ticketId } = req.params;

  const ticket = await Ticket.findById(ticketId)
    .populate("user", "name email phone department")
    .populate("assignedTo", "name email specialization")
    .populate("internalComments.author", "name email role")
    .populate("publicComments.author", "name email role")
    .populate("proofs")
    .lean();

  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  // Verify engineer is assigned to this ticket
  if (ticket.assignedTo._id.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: "Access denied - Ticket not assigned to you",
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
      durationWorked: ticket.startedAt
        ? Math.round(
            (new Date() - new Date(ticket.startedAt)) / (1000 * 60 * 60)
          )
        : 0,
    },
  });
});

// ============= START WORKING ON TICKET =============
export const startTicketWork = asyncHandler(async (req, res) => {
  const { ticketId } = req.params;

  const ticket = await Ticket.findById(ticketId);

  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  if (ticket.assignedTo.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: "Access denied",
    });
  }

  const normalizedStatus = String(ticket.status || "").trim().toLowerCase();
  if (!["assigned", "reopened"].includes(normalizedStatus)) {
    return res.status(400).json({
      success: false,
      message: `Ticket must be in Assigned or Reopened status to start work (current: ${ticket.status || "Unknown"})`,
    });
  }

  // Record time to start
  const previousStatus = ticket.status;
  const timeToStart =
    new Date() - new Date(ticket.createdAt);

  ticket.status = "In Progress";
  ticket.startedAt = new Date();
  ticket.metrics = {
    ...ticket.metrics,
    timeToStart,
  };

  await ticket.save();

  // Record status change
  await StatusHistory.create({
    ticket: ticketId,
    previousStatus,
    currentStatus: "In Progress",
    changedBy: req.user._id,
    changedByRole: req.user.role,
    reason: "Engineer started working on ticket",
  });

  // Notify user
  await Notification.create({
    user: ticket.user,
    ticket: ticketId,
    type: "status_changed",
    title: "Work Started",
    message: `Engineer ${req.user.name} started working on your ticket`,
    triggeredBy: req.user._id,
    data: {
      previousStatus,
      newStatus: "In Progress",
    },
  });

  res.status(200).json({
    success: true,
    message: "Work started on ticket",
    ticket,
  });
});

// ============= UPDATE TICKET STATUS =============
export const updateTicketStatus = asyncHandler(async (req, res) => {
  const { ticketId } = req.params;
  const { newStatus, reason, engineerComment } = req.body;

  const validStatuses = ["In Progress", "Solved"];

  if (!newStatus || !validStatuses.includes(newStatus)) {
    return res.status(400).json({
      success: false,
      message: `Invalid status. Engineer can update to: ${validStatuses.join(", ")}`,
    });
  }

  const ticket = await Ticket.findById(ticketId);

  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  if (ticket.assignedTo.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: "Access denied",
    });
  }

  const normalizedCurrentStatus = String(ticket.status || "").trim().toLowerCase();
  if (normalizedCurrentStatus === "closed") {
    return res.status(400).json({
      success: false,
      message: "Closed ticket status cannot be updated",
    });
  }

  if (newStatus === "Solved" && !ticket.proofs.length) {
    return res.status(400).json({
      success: false,
      message: "Cannot resolve ticket without uploading proof of resolution",
    });
  }

  const previousStatus = ticket.status;
  const incomingComment = String(engineerComment || "").trim() || String(reason || "").trim();
  const statusToPersist =
    newStatus === "Solved" ? "WaitingForUserConfirmation" : newStatus;

  if (newStatus === "Solved" && !incomingComment && !ticket.engineerComment) {
    return res.status(400).json({
      success: false,
      message: "Engineer comment is required when marking ticket as solved",
    });
  }

  ticket.status = statusToPersist;

  if (newStatus === "Solved") {
    ticket.resolvedAt = new Date();
    ticket.solvedAt = new Date();
    ticket.engineerComment = incomingComment || ticket.engineerComment;

    // Calculate resolution time
    const resolutionTime = new Date() - new Date(ticket.createdAt);
    ticket.metrics = {
      ...ticket.metrics,
      resolutionTime,
    };
  }

  await ticket.save();

  // Record status change
  await StatusHistory.create({
    ticket: ticketId,
    previousStatus,
    currentStatus: statusToPersist,
    changedBy: req.user._id,
    changedByRole: "engineer",
    reason: reason || "",
  });

  // Notify user
  await Notification.create({
    user: ticket.user,
    ticket: ticketId,
    type: "status_changed",
    title: `Ticket ${statusToPersist}`,
    message:
      statusToPersist === "WaitingForUserConfirmation"
        ? "Engineer marked your ticket as solved. Please confirm YES/NO."
        : `Your ticket has been marked as ${statusToPersist}`,
    triggeredBy: req.user._id,
    data: {
      previousStatus,
      newStatus: statusToPersist,
    },
  });

  res.status(200).json({
    success: true,
    message: `Ticket status updated to ${statusToPersist}`,
    ticket,
  });
});

// ============= UPLOAD PROOF OF RESOLUTION =============
export const uploadProof = asyncHandler(async (req, res) => {
  const { ticketId } = req.params;
  const { description } = req.body;

  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "No file uploaded",
    });
  }

  const ticket = await Ticket.findById(ticketId);

  if (!ticket) {
    await deleteFile(req.file.path);
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  if (ticket.assignedTo.toString() !== req.user._id.toString()) {
    await deleteFile(req.file.path);
    return res.status(403).json({
      success: false,
      message: "Access denied",
    });
  }

  // Create proof record
  const proof = await Proof.create({
    ticket: ticketId,
    uploadedBy: req.user._id,
    uploadedByRole: isEngineerRole(req.user.role) ? "engineer" : req.user.role,
    filename: req.file.filename,
    originalName: req.file.originalname,
    filePath: req.file.path,
    fileSize: req.file.size,
    mimeType: req.file.mimetype,
    fileType: getFileType(req.file.mimetype),
    description: description || "",
    publicUrl: generatePublicUrl(req.file.filename, ticketId),
    metadata: {
      uploadedAt: new Date(),
      ipAddress: req.ip,
    },
  });

  // Add proof reference to ticket
  ticket.proofs.push(proof._id);
  ticket.engineerProofImage = proof.publicUrl;
  if (description?.trim()) {
    ticket.engineerComment = description.trim();
  }
  await ticket.save();

  // Notify user
  await Notification.create({
    user: ticket.user,
    ticket: ticketId,
    type: "proof_uploaded",
    title: "Proof of Resolution Uploaded",
    message: `Engineer ${req.user.name} uploaded proof for your ticket`,
    triggeredBy: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: "Proof uploaded successfully",
    proof,
  });
});

// ============= DELETE PROOF OF RESOLUTION =============
export const deleteProof = asyncHandler(async (req, res) => {
  const { ticketId, proofId } = req.params;

  const ticket = await Ticket.findById(ticketId).populate("proofs");

  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  if (ticket.assignedTo.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: "Access denied",
    });
  }

  const proof = await Proof.findById(proofId);
  if (!proof) {
    return res.status(404).json({
      success: false,
      message: "Proof not found",
    });
  }

  if (proof.ticket.toString() !== ticketId) {
    return res.status(400).json({
      success: false,
      message: "Proof does not belong to this ticket",
    });
  }

  ticket.proofs = ticket.proofs.filter((item) => item._id.toString() !== proofId);

  // Keep engineerProofImage synced with latest remaining proof.
  if (ticket.engineerProofImage === proof.publicUrl) {
    const remainingLatest = ticket.proofs[ticket.proofs.length - 1];
    ticket.engineerProofImage = remainingLatest?.publicUrl || "";
  }

  await ticket.save();

  await Proof.findByIdAndDelete(proofId);

  if (proof.filePath) {
    await deleteFile(proof.filePath).catch(() => {});
  }

  res.status(200).json({
    success: true,
    message: "Proof deleted successfully",
  });
});

// ============= ADD INTERNAL COMMENT =============
export const addInternalComment = asyncHandler(async (req, res) => {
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

  if (ticket.assignedTo.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: "Access denied",
    });
  }

  ticket.internalComments.push({
    author: req.user._id,
    authorRole: isEngineerRole(req.user.role) ? "engineer" : req.user.role,
    text: text.trim(),
    createdAt: new Date(),
  });

  await ticket.save();

  res.status(201).json({
    success: true,
    message: "Internal comment added",
    comment: ticket.internalComments[ticket.internalComments.length - 1],
  });
});

// ============= REASSIGN TICKET =============
export const reassignTicket = asyncHandler(async (req, res) => {
  const { ticketId } = req.params;
  const { newEngineerId, reason } = req.body;

  const ticket = await Ticket.findById(ticketId);

  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  // Only currently assigned engineer or boss can reassign
  if (
    isEngineerRole(req.user.role) &&
    ticket.assignedTo.toString() !== req.user._id.toString()
  ) {
    return res.status(403).json({
      success: false,
      message: "Only assigned engineer or boss can reassign",
    });
  }

  const newEngineer = await User.findById(newEngineerId);

  if (!newEngineer || !isEngineerRole(newEngineer.role)) {
    return res.status(404).json({
      success: false,
      message: "Engineer not found",
    });
  }

  if (req.user?.companyModel === "ServiceProvider") {
    if (
      String(newEngineer.company || "") !== String(req.user.company || "") ||
      String(newEngineer.companyModel || "") !== "ServiceProvider"
    ) {
      return res.status(403).json({
        success: false,
        message: "Engineer does not belong to your company",
      });
    }
  }

  const ticketCategory = ticket?.subCategory || ticket?.category;
  if (!isEngineerCompatibleWithCategory(newEngineer, ticketCategory)) {
    return res.status(400).json({
      success: false,
      message: `Ticket category "${ticketCategory}" should be assigned to ${CATEGORY_TO_SPECIALIZATION[ticketCategory]} or General Support engineer`,
    });
  }

  // Record old assignment
  ticket.assignmentHistory.push({
    engineer: ticket.assignedTo,
    assignedAt: new Date(ticket.updatedAt),
    assignedBy: isEngineerRole(req.user.role) ? req.user._id : null,
    unassignedAt: new Date(),
    unassignReason: reason || "Reassigned by engineer",
  });

  const oldEngineer = ticket.assignedTo;
  ticket.assignedTo = newEngineerId;
  ticket.status = "Assigned";

  await ticket.save();

  // Record status change
  await StatusHistory.create({
    ticket: ticketId,
    previousStatus: "In Progress",
    currentStatus: "Assigned",
    changedBy: req.user._id,
    changedByRole: req.user.role,
    reason: `Reassigned to ${newEngineer.name}`,
  });

  // Notify new engineer
  await Notification.create({
    user: newEngineerId,
    ticket: ticketId,
    type: "ticket_assigned",
    title: "Ticket Assigned to You",
    message: `Ticket #${ticketId} has been assigned to you`,
    triggeredBy: req.user._id,
  });

  res.status(200).json({
    success: true,
    message: "Ticket reassigned successfully",
    ticket,
  });
});

// ============= GET ENGINEER STATISTICS =============
export const getEngineerStatistics = asyncHandler(async (req, res) => {
  const engineer = await User.findById(req.user._id);
  await autoReassignIncompatibleTickets(engineer);

  const stats = await Ticket.aggregate([
    { $match: { assignedTo: req.user._id } },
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
        avgResolutionTime: {
          $avg: "$metrics.resolutionTime",
        },
      },
    },
  ]);

  const ratingStats = await Ticket.aggregate([
    {
      $match: {
        assignedTo: req.user._id,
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

  const computedSatisfactionRating = Math.round(Number(ratingStats[0]?.avgRating || 0) * 100) / 100;

  res.status(200).json({
    success: true,
    statistics: {
      ticketsAssigned: engineer.engineerStats.totalTicketsAssigned,
      ticketsResolved: engineer.engineerStats.ticketsResolved,
      satisfactionRating: computedSatisfactionRating || engineer.engineerStats.satisfactionRating || 0,
      isAvailable: engineer.engineerStats.isAvailable,
      breakdown: stats[0] || {},
    },
  });
});
