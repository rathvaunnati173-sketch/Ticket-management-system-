import mongoose from "mongoose";
import Ticket from "../models/ticket.model.js";
import ServiceProvider from "../models/serviceProvider.model.js";
import User from "../models/user.model.js";
import { asyncHandler } from "../middleware/errorHandler.js";

const objectIdPattern = /^[0-9a-fA-F]{24}$/;

export const getResolutionsByCompany = asyncHandler(async (req, res) => {
  const { companyId } = req.params;

  if (process.env.NODE_ENV !== "production") {
    console.log("[resolutions/company] companyId:", companyId);
  }

  if (!objectIdPattern.test(String(companyId || ""))) {
    return res.status(400).json({
      success: false,
      message: "Invalid companyId",
    });
  }

  const companyObjectId = new mongoose.Types.ObjectId(companyId);

  const company = await ServiceProvider.findById(companyObjectId).select("name");
  if (!company) {
    return res.status(404).json({
      success: false,
      message: "Company not found",
    });
  }

  // Some legacy tickets may not have `serviceProvider` set even though the assigned
  // engineer belongs to the service provider. Include those by matching engineers.
  const companyEngineerIds = await User.find({
    role: { $in: ["sp_engineer", "engineer", "Engineer"] },
    $or: [
      { company: companyObjectId, companyModel: "ServiceProvider" },
      { serviceProvider: companyObjectId },
    ],
  })
    .select("_id")
    .lean();

  const engineerIdList = companyEngineerIds.map((user) => user._id);

  const tickets = await Ticket.find({
    $and: [
      {
        $or: [
          { serviceProvider: companyObjectId },
          ...(engineerIdList.length ? [{ assignedTo: { $in: engineerIdList } }] : []),
        ],
      },
      {
        $or: [
          { engineerProofImage: { $exists: true, $ne: "" } },
          { proofs: { $exists: true, $not: { $size: 0 } } },
        ],
      },
    ],
  })
    .sort({ solvedAt: -1, resolvedAt: -1, updatedAt: -1 })
    .populate("user", "name email")
    .populate("assignedTo", "name email")
    .populate("serviceProvider", "name")
    .populate("proofs", "publicUrl originalName createdAt isVerified")
    .select(
      "title status createdAt engineerComment engineerProofImage solvedAt resolvedAt user assignedTo serviceProvider proofs"
    );

  if (process.env.NODE_ENV !== "production") {
    console.log("[resolutions/company] fetched tickets:", tickets.length);
    console.log(
      "[resolutions/company] sample:",
      (tickets || []).slice(0, 5).map((ticket) => ({
        _id: ticket?._id,
        serviceProvider: ticket?.serviceProvider?._id || ticket?.serviceProvider || null,
        assignedTo: ticket?.assignedTo?._id || ticket?.assignedTo || null,
        hasLegacyProof: Boolean(String(ticket?.engineerProofImage || "").trim()),
        proofCount: Array.isArray(ticket?.proofs) ? ticket.proofs.length : 0,
      }))
    );
  }

  res.status(200).json({
    success: true,
    company: { _id: company._id, name: company.name },
    count: tickets.length,
    resolutions: tickets,
  });
});
