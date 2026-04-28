import express from "express";
import { protectRoute } from "../middleware/protectRoute.js";
import {
  authorize,
  validateTicketId,
  validateTicketCreate,
  sanitizeInput,
} from "../middleware/authorization.js";
import {
  createTicket,
  getMyTickets,
  getTicketDetails,
  addPublicComment,
  acknowledgeResolution,
  confirmIssueResolved,
  reopenTicketByUser,
  submitTicketPayment,
  rateSatisfaction,
  getMyStatistics,
  downloadProof,
  deleteMyTicket,
} from "../controllers/user.ticket.controller.js";
import { upload, validateFileUpload } from "../middleware/fileUpload.js";

const userTicketRouter = express.Router();

// All routes require authentication
userTicketRouter.use(protectRoute);

// User can only access user routes
userTicketRouter.use(authorize("user", "boss"));

// ============= TICKET MANAGEMENT =============
// Create a new ticket
userTicketRouter.post("/create", sanitizeInput, validateTicketCreate, createTicket);

// Get user's own tickets
userTicketRouter.get("/my-tickets", getMyTickets);

// Get statistics
userTicketRouter.get("/statistics", getMyStatistics);

// Get single ticket details
userTicketRouter.get("/:ticketId", validateTicketId, getTicketDetails);

// ============= COMMENTS & INTERACTIONS =============
// Add public comment
userTicketRouter.post("/:ticketId/comments", validateTicketId, sanitizeInput, addPublicComment);

// Acknowledge resolution and close ticket
userTicketRouter.post("/:ticketId/acknowledge", validateTicketId, acknowledgeResolution);
userTicketRouter.put("/confirm/:ticketId", validateTicketId, confirmIssueResolved);
userTicketRouter.put("/reopen/:ticketId", validateTicketId, sanitizeInput, reopenTicketByUser);
userTicketRouter.post(
  "/pay/:ticketId",
  validateTicketId,
  upload.single("paymentScreenshot"),
  validateFileUpload,
  submitTicketPayment
);

// Rate engineer satisfaction
userTicketRouter.post("/:ticketId/rate", validateTicketId, rateSatisfaction);

// Download proof attachment
userTicketRouter.get("/:ticketId/proofs/:proofId/download", validateTicketId, downloadProof);

// Delete own ticket
userTicketRouter.delete("/:ticketId", validateTicketId, deleteMyTicket);

export default userTicketRouter;
