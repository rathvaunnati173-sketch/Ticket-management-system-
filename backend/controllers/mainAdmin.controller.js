import Ticket from "../models/ticket.model.js";
import Proof from "../models/proof.model.js";
import Notification from "../models/notification.model.js";
import StatusHistory from "../models/statusHistory.model.js";
import User from "../models/user.model.js";
import ServiceProvider from "../models/serviceProvider.model.js";
import { asyncHandler } from "../middleware/errorHandler.js";

const APPROVED_BY_USER_STATUS = "approvedbyuser";
const REOPENED_STATUS = "reopened";

const normalizedStatusExpr = {
  $toLower: {
    $trim: {
      input: { $ifNull: ["$status", ""] },
    },
  },
};

const billingEligibleStatusExpr = {
  $in: [normalizedStatusExpr, [APPROVED_BY_USER_STATUS, REOPENED_STATUS]],
};

const normalizeWorkflowValue = (value) =>
  String(value || "")
    .trim()
    .toLowerCase();

export const getBillingManagementTickets = asyncHandler(async (req, res) => {
  const tickets = await Ticket.find({ $expr: billingEligibleStatusExpr })
    .sort("-updatedAt")
    .populate("user", "name email")
    .populate("assignedTo", "name email")
    .populate("proofs", "publicUrl originalName createdAt")
    .select(
      "title status user assignedTo solvedAt resolvedAt billingAmount billingStatus billingDescription billingGeneratedDate proofs engineerProofImage paymentStatus"
    )
    .lean();

  const ticketIds = tickets.map((ticket) => ticket._id);
  const orphanProofs = await Proof.find({
    ticket: { $in: ticketIds },
  })
    .select("ticket publicUrl originalName createdAt")
    .lean();

  const orphanProofsByTicketId = orphanProofs.reduce((acc, proof) => {
    const key = String(proof.ticket);
    if (!acc[key]) acc[key] = [];
    acc[key].push({
      _id: proof._id,
      publicUrl: proof.publicUrl,
      originalName: proof.originalName,
      createdAt: proof.createdAt,
    });
    return acc;
  }, {});

  const ticketsWithProof = tickets.map((ticket) => {
    const fromTicketProofs = (ticket.proofs || []).map((proof) => ({
      _id: proof?._id,
      publicUrl: proof?.publicUrl,
      originalName: proof?.originalName,
      createdAt: proof?.createdAt,
    }));
    const fromOrphanProofs = orphanProofsByTicketId[String(ticket._id)] || [];
    const mergedProofs = [...fromTicketProofs];

    for (const proof of fromOrphanProofs) {
      if (!mergedProofs.some((item) => String(item._id) === String(proof._id))) {
        mergedProofs.push(proof);
      }
    }

    const legacyProofUrl = String(ticket.engineerProofImage || "").trim();
    if (legacyProofUrl) {
      const legacyAlreadyPresent = mergedProofs.some(
        (proof) => String(proof.publicUrl || "").trim() === legacyProofUrl
      );
      if (!legacyAlreadyPresent) {
        mergedProofs.push({
          _id: `legacy-${ticket._id}`,
          publicUrl: legacyProofUrl,
          originalName: "Engineer Proof",
          createdAt: ticket.resolvedAt || ticket.solvedAt || ticket.updatedAt,
        });
      }
    }

    return {
      ...ticket,
      proofFiles: mergedProofs.filter((proof) => String(proof.publicUrl || "").trim()),
      hasProof: mergedProofs.some((proof) => String(proof.publicUrl || "").trim()),
    };
  });

  res.status(200).json({
    success: true,
    count: ticketsWithProof.length,
    tickets: ticketsWithProof,
  });
});

export const generateBilling = asyncHandler(async (req, res) => {
  const { ticketId } = req.params;
  const { billingAmount, billingDescription = "" } = req.body;

  if (billingAmount === undefined || Number(billingAmount) <= 0) {
    return res.status(400).json({
      success: false,
      message: "billingAmount must be greater than 0",
    });
  }

  const ticket = await Ticket.findById(ticketId);
  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  const normalizedStatus = String(ticket.status || "").trim().toLowerCase();
  if (![APPROVED_BY_USER_STATUS, REOPENED_STATUS].includes(normalizedStatus)) {
    return res.status(400).json({
      success: false,
      message: `Billing can be generated only for ApprovedByUser or Reopened tickets (current: ${ticket.status || "Unknown"})`,
    });
  }

  const directProofCount = Array.isArray(ticket.proofs) ? ticket.proofs.length : 0;
  const orphanProofExists = await Proof.exists({ ticket: ticket._id });
  const hasProof =
    directProofCount > 0 ||
    Boolean(orphanProofExists) ||
    Boolean(String(ticket.engineerProofImage || "").trim());
  if (!hasProof) {
    return res.status(400).json({
      success: false,
      message: "Cannot generate billing before engineer proof is uploaded",
    });
  }

  ticket.billingAmount = Number(billingAmount);
  ticket.billingDescription = String(billingDescription || "").trim();
  ticket.billingGeneratedDate = new Date();
  ticket.billingStatus = "Pending";
  ticket.paymentStatus = "None";

  await ticket.save();

  await Notification.create({
    user: ticket.user,
    ticket: ticket._id,
    type: "comment_added",
    title: "Billing Generated",
    message: `Billing generated for ticket "${ticket.title}". Please complete payment.`,
    triggeredBy: req.user._id,
  });

  res.status(200).json({
    success: true,
    message: "Billing generated successfully",
    ticket,
  });
});

export const getSubmittedPayments = asyncHandler(async (req, res) => {
  const tickets = await Ticket.find({
    $or: [
      { paymentStatus: { $regex: /submitted/i } },
      { paymentScreenshot: { $exists: true, $ne: "" } },
      { transactionId: { $exists: true, $ne: "" } },
      { paymentDate: { $ne: null } },
    ],
  })
    .sort({ paymentDate: -1, updatedAt: -1 })
    .populate("user", "name email")
    .populate("assignedTo", "name email")
    .select(
      "title description category status user assignedTo billingAmount billingStatus billingDescription billingGeneratedDate paymentScreenshot paymentDate transactionId paymentStatus createdAt"
    );

  res.status(200).json({
    success: true,
    count: tickets.length,
    tickets,
  });
});

export const getMainAdminProofs = asyncHandler(async (_req, res) => {
  const tickets = await Ticket.find({
    $or: [
      { engineerProofImage: { $exists: true, $ne: "" } },
      { proofs: { $exists: true, $not: { $size: 0 } } },
    ],
  })
    .sort("-updatedAt")
    .populate("user", "name email")
    .populate("assignedTo", "name email")
    .populate("proofs", "publicUrl originalName createdAt isVerified")
    .select(
      "title status engineerComment engineerProofImage solvedAt resolvedAt user assignedTo proofs"
    );

  res.status(200).json({
    success: true,
    count: tickets.length,
    tickets,
  });
});

export const verifyPayment = asyncHandler(async (req, res) => {
  const { ticketId } = req.params;

  const ticket = await Ticket.findById(ticketId);
  if (!ticket) {
    return res.status(404).json({
      success: false,
      message: "Ticket not found",
    });
  }

  const normalizedPaymentStatus = normalizeWorkflowValue(ticket.paymentStatus);
  if (normalizedPaymentStatus !== "submitted") {
    return res.status(400).json({
      success: false,
      message: "Payment is not submitted for this ticket",
    });
  }

  const previousStatus = ticket.status;

  ticket.billingStatus = "Paid";
  ticket.paymentStatus = "Verified";
  ticket.status = "Closed";
  ticket.closedAt = new Date();

  await ticket.save();

  await StatusHistory.create({
    ticket: ticket._id,
    previousStatus,
    currentStatus: "Closed",
    changedBy: req.user._id,
    changedByRole: req.user.role,
    reason: "Main admin verified payment and closed ticket",
  });

  await Notification.create({
    user: ticket.user,
    ticket: ticket._id,
    type: "ticket_closed",
    title: "Payment Verified",
    message: "Payment verified by main admin. Ticket is now closed.",
    triggeredBy: req.user._id,
  });

  res.status(200).json({
    success: true,
    message: "Payment verified and ticket closed",
    ticket,
  });
});

export const getMainAdminReports = asyncHandler(async (_req, res) => {
  const getSafeInt = (value, fallback) => {
    const parsed = Number.parseInt(String(value), 10);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  const page = Math.max(1, getSafeInt(_req.query?.page, 1));
  const limit = Math.min(200, Math.max(1, getSafeInt(_req.query?.limit, 25)));
  const skip = (page - 1) * limit;

  const engineerRoles = ["sp_engineer", "engineer", "Engineer"];
  const clientUserRoles = ["client_user", "client_admin", "user"];

  const [
    totalTickets,
    assignedTicketsCount,
    totalCompanies,
    totalEngineers,
    totalUsers,
    paidTotals,
    revenueTotals,
    pendingPayments,
    reopenedCount,
    monthlyRevenue,
    ticketList,
  ] = await Promise.all([
    Ticket.countDocuments({}),
    Ticket.countDocuments({ assignedTo: { $ne: null } }),
    ServiceProvider.countDocuments({}),
    User.countDocuments({
      companyModel: "ServiceProvider",
      role: { $in: engineerRoles },
    }),
    User.countDocuments({ role: { $in: clientUserRoles } }),
    Ticket.aggregate([
      { $match: { billingStatus: "Paid" } },
      {
        $group: {
          _id: null,
          totalPaidAmount: { $sum: "$billingAmount" },
        },
      },
    ]),
    Ticket.aggregate([
      { $match: { billingAmount: { $gt: 0 } } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$billingAmount" },
        },
      },
    ]),
    Ticket.countDocuments({ billingStatus: "Pending", billingAmount: { $gt: 0 } }),
    Ticket.countDocuments({ status: "Reopened" }),
    Ticket.aggregate([
      { $match: { billingStatus: "Paid", paymentDate: { $ne: null } } },
      {
        $group: {
          _id: {
            year: { $year: "$paymentDate" },
            month: { $month: "$paymentDate" },
          },
          amount: { $sum: "$billingAmount" },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]),
    Ticket.find({})
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("user", "name email")
      .populate("serviceProvider", "name companyType")
      .populate("assignedTo", "name email specialization")
      .select("_id title status createdAt user serviceProvider assignedTo")
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    report: {
      totalUsers,
      totalCompanies,
      totalEngineers,
      totalTickets,
      assignedTicketsCount,
      totalRevenue: revenueTotals[0]?.totalRevenue || 0,
      totalPaidAmount: paidTotals[0]?.totalPaidAmount || 0,
      pendingPaymentsCount: pendingPayments,
      reopenedTicketsCount: reopenedCount,
      monthlyRevenue,
      ticketList,
      ticketListPagination: {
        page,
        limit,
        total: totalTickets,
        pages: Math.max(1, Math.ceil(totalTickets / limit)),
      },
    },
  });
});

export const getMainAdminTicketDetails = asyncHandler(async (req, res) => {
  const { ticketId } = req.params;

  const ticket = await Ticket.findById(ticketId)
    .populate("user", "name email phone department")
    .populate("serviceProvider", "name companyType email phone")
    .populate("clientCompany", "name email phone")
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

  const statusHistory = await StatusHistory.find({ ticket: ticketId })
    .sort({ createdAt: -1 })
    .populate("changedBy", "name email role");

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

export const getMainAdminTickets = asyncHandler(async (req, res) => {
  const getSafeInt = (value, fallback) => {
    const parsed = Number.parseInt(String(value), 10);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  const page = Math.max(1, getSafeInt(req.query?.page, 1));
  const limit = Math.min(200, Math.max(1, getSafeInt(req.query?.limit, 25)));
  const skip = (page - 1) * limit;

  const [total, tickets] = await Promise.all([
    Ticket.countDocuments({}),
    Ticket.find({})
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("user", "name email")
      .populate("serviceProvider", "name companyType")
      .populate("assignedTo", "name email specialization")
      .select("_id title status createdAt user serviceProvider assignedTo")
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    tickets,
    pagination: {
      page,
      limit,
      total,
      pages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const getMainAdminCompanies = asyncHandler(async (req, res) => {
  const includeAll = ["1", "true", "yes"].includes(String(req.query?.all || "").trim().toLowerCase());
  const includeInactive = ["1", "true", "yes"].includes(
    String(req.query?.includeInactive || "").trim().toLowerCase()
  );

  if (includeAll) {
    const companies = await ServiceProvider.find(includeInactive ? {} : { isActive: { $ne: false } })
      .sort({ createdAt: -1 })
      .select("_id name logo companyType email phone isActive createdAt")
      .lean();

    return res.status(200).json({
      success: true,
      companies,
      count: companies.length,
    });
  }

  // Default: show companies that were created via the "Company Admin password setup link" flow.
  // This avoids listing legacy/self-registered ServiceProviders that are not part of main-admin managed companies.
  const invitedCompanyAdmins = await User.find({
    companyModel: "ServiceProvider",
    role: "companyAdmin",
    $or: [
      { mustSetPassword: true },
      { passwordSetupTokenUsedAt: { $exists: true, $ne: null } },
      { passwordSetupTokenHash: { $exists: true, $ne: "" } },
      { passwordSetupTokenExpiresAt: { $exists: true, $ne: null } },
    ],
  })
    .select("company")
    .lean();

  const companyIds = Array.from(
    new Set((invitedCompanyAdmins || []).map((admin) => String(admin.company || "")).filter(Boolean))
  );

  if (!companyIds.length) {
    return res.status(200).json({
      success: true,
      companies: [],
      count: 0,
    });
  }

  const companies = await ServiceProvider.find({
    _id: { $in: companyIds },
    ...(includeInactive ? {} : { isActive: { $ne: false } }),
  })
    .sort({ createdAt: -1 })
    .select("_id name logo companyType email phone isActive createdAt")
    .lean();

  res.status(200).json({
    success: true,
    companies,
    count: companies.length,
  });
});

export const deactivateMainAdminCompany = asyncHandler(async (req, res) => {
  const { companyId } = req.params;
  const cascade = ["1", "true", "yes"].includes(String(req.query?.cascade || "").trim().toLowerCase());

  const objectIdPattern = /^[0-9a-fA-F]{24}$/;
  if (!objectIdPattern.test(String(companyId || ""))) {
    return res.status(400).json({
      success: false,
      message: "Invalid company ID format",
    });
  }

  const company = await ServiceProvider.findById(companyId);
  if (!company) {
    return res.status(404).json({
      success: false,
      message: "Company not found",
    });
  }

  company.isActive = false;
  await company.save();

  if (cascade) {
    await User.updateMany(
      { company: company._id, companyModel: "ServiceProvider" },
      { $set: { isActive: false } }
    );
  }

  res.status(200).json({
    success: true,
    message: cascade ? "Company and users deactivated" : "Company deactivated",
    company: {
      id: company._id,
      name: company.name,
      isActive: company.isActive,
    },
  });
});

export const bulkDeactivateMainAdminCompanies = asyncHandler(async (req, res) => {
  const cascade = ["1", "true", "yes"].includes(String(req.query?.cascade || "").trim().toLowerCase());
  const keepNamesRaw = Array.isArray(req.body?.keepCompanyNames) ? req.body.keepCompanyNames : [];

  const normalizeName = (value) => String(value || "").trim().toLowerCase();
  const keepNames = Array.from(new Set(keepNamesRaw.map(normalizeName).filter(Boolean)));

  if (!keepNames.length) {
    return res.status(400).json({
      success: false,
      message: "keepCompanyNames is required",
    });
  }

  const companies = await ServiceProvider.find({})
    .select("_id name isActive")
    .lean();

  const keepIds = [];
  const deactivateIds = [];

  for (const company of companies) {
    const normalized = normalizeName(company?.name);
    if (keepNames.includes(normalized)) {
      keepIds.push(company._id);
    } else if (company?.isActive !== false) {
      deactivateIds.push(company._id);
    }
  }

  if (deactivateIds.length) {
    await ServiceProvider.updateMany({ _id: { $in: deactivateIds } }, { $set: { isActive: false } });

    if (cascade) {
      await User.updateMany(
        { company: { $in: deactivateIds }, companyModel: "ServiceProvider" },
        { $set: { isActive: false } }
      );
    }
  }

  res.status(200).json({
    success: true,
    message: cascade
      ? "Companies and users deactivated"
      : "Companies deactivated",
    keptCompaniesMatched: keepIds.length,
    deactivatedCompanies: deactivateIds.length,
  });
});

export const getMainAdminUsers = asyncHandler(async (req, res) => {
  const getSafeInt = (value, fallback) => {
    const parsed = Number.parseInt(String(value), 10);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  const page = Math.max(1, getSafeInt(req.query?.page, 1));
  const limit = Math.min(200, Math.max(1, getSafeInt(req.query?.limit, 25)));
  const skip = (page - 1) * limit;

  const includeAll = ["1", "true", "yes"].includes(String(req.query?.all || "").trim().toLowerCase());
  const includeInactive = ["1", "true", "yes"].includes(
    String(req.query?.includeInactive || "").trim().toLowerCase()
  );

  // Default: show only end-users (not engineers/company admins/main admins)
  // Also default to active users only (treat missing isActive as not active).
  const roleFilter = includeAll ? {} : { role: { $in: ["user", "client_user"] } };
  const activeFilter = includeInactive ? {} : { isActive: true };
  const filter = { ...roleFilter, ...activeFilter };

  const [total, users] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("company", "name companyType email")
      .select("name email role portal company companyModel isActive createdAt")
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    users,
    pagination: {
      page,
      limit,
      total,
      pages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const deactivateMainAdminUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  const objectIdPattern = /^[0-9a-fA-F]{24}$/;
  if (!objectIdPattern.test(String(userId || ""))) {
    return res.status(400).json({
      success: false,
      message: "Invalid user ID format",
    });
  }

  if (String(req.user?._id || "") === String(userId)) {
    return res.status(400).json({
      success: false,
      message: "You cannot deactivate your own account",
    });
  }

  const user = await User.findById(userId).select("_id name email role isActive");
  if (!user) {
    return res.status(404).json({
      success: false,
      message: "User not found",
    });
  }

  if (String(user.role || "").trim().toLowerCase() === "mainadmin") {
    return res.status(403).json({
      success: false,
      message: "Cannot deactivate a main admin account",
    });
  }

  user.isActive = false;
  await user.save();

  res.status(200).json({
    success: true,
    message: "User deactivated",
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
    },
  });
});

export const bulkDeactivateMainAdminUsers = asyncHandler(async (req, res) => {
  const keepNamesRaw = Array.isArray(req.body?.keepUserNames) ? req.body.keepUserNames : [];
  const keepEmailsRaw = Array.isArray(req.body?.keepUserEmails) ? req.body.keepUserEmails : [];

  const normalizeName = (value) => String(value || "").trim().toLowerCase();
  const normalizeEmail = (value) => String(value || "").trim().toLowerCase();

  const keepNames = Array.from(new Set(keepNamesRaw.map(normalizeName).filter(Boolean)));
  const keepEmails = Array.from(new Set(keepEmailsRaw.map(normalizeEmail).filter(Boolean)));

  if (!keepNames.length && !keepEmails.length) {
    return res.status(400).json({
      success: false,
      message: "keepUserNames or keepUserEmails is required",
    });
  }

  const users = await User.find({ role: { $in: ["user", "client_user"] } })
    .select("_id name email isActive")
    .lean();

  const keepIds = [];
  const deactivateIds = [];

  for (const user of users) {
    const normalizedName = normalizeName(user?.name);
    const normalizedEmail = normalizeEmail(user?.email);
    const shouldKeep =
      (keepNames.length && keepNames.includes(normalizedName)) ||
      (keepEmails.length && keepEmails.includes(normalizedEmail));

    if (shouldKeep) {
      keepIds.push(user._id);
    } else if (user?.isActive !== false) {
      deactivateIds.push(user._id);
    }
  }

  if (deactivateIds.length) {
    await User.updateMany({ _id: { $in: deactivateIds } }, { $set: { isActive: false } });
  }

  res.status(200).json({
    success: true,
    message: "Users deactivated",
    keptUsersMatched: keepIds.length,
    deactivatedUsers: deactivateIds.length,
  });
});
