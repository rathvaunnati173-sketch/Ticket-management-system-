import express from "express";
import { protectRoute } from "../middleware/protectRoute.js";
import {
  authorize,
  verifyEngineerAccess,
  validateTicketId,
  sanitizeInput,
} from "../middleware/authorization.js";
import { upload, validateFileUpload } from "../middleware/fileUpload.js";
import {
  getAssignedTickets,
  getAssignedTicketDetails,
  startTicketWork,
  updateTicketStatus,
  uploadProof,
  deleteProof,
  addInternalComment,
  reassignTicket,
  getEngineerStatistics,
} from "../controllers/engineer.controller.js";

const engineerTicketRouter = express.Router();

// All routes require authentication
engineerTicketRouter.use(protectRoute);

// Engineer can only access engineer routes
engineerTicketRouter.use(authorize("engineer", "sp_engineer", "boss", "sp_admin", "sp_manager"));

// ============= VIEW TICKETS =============
// Get assigned tickets
engineerTicketRouter.get("/assigned-tickets", getAssignedTickets);

// Get assigned ticket details
engineerTicketRouter.get(
  "/:ticketId/details",
  validateTicketId,
  verifyEngineerAccess,
  getAssignedTicketDetails
);

// Get engineer statistics
engineerTicketRouter.get("/statistics", getEngineerStatistics);

// ============= WORK MANAGEMENT =============
// Start working on ticket
engineerTicketRouter.post(
  "/:ticketId/start",
  validateTicketId,
  verifyEngineerAccess,
  startTicketWork
);

// Update ticket status
engineerTicketRouter.put(
  "/:ticketId/status",
  validateTicketId,
  verifyEngineerAccess,
  updateTicketStatus
);

// ============= PROOF UPLOAD =============
// Upload proof of resolution
engineerTicketRouter.post(
  "/:ticketId/proof",
  validateTicketId,
  verifyEngineerAccess,
  upload.single("proof"),
  validateFileUpload,
  uploadProof
);
engineerTicketRouter.delete(
  "/:ticketId/proof/:proofId",
  validateTicketId,
  verifyEngineerAccess,
  deleteProof
);

// ============= COMMENTS =============
// Add internal comment (visible to engineers and boss only)
engineerTicketRouter.post(
  "/:ticketId/internal-comment",
  validateTicketId,
  verifyEngineerAccess,
  sanitizeInput,
  addInternalComment
);

// ============= REASSIGNMENT =============
// Reassign ticket to another engineer
engineerTicketRouter.post(
  "/:ticketId/reassign",
  validateTicketId,
  verifyEngineerAccess,
  reassignTicket
);

export default engineerTicketRouter;
