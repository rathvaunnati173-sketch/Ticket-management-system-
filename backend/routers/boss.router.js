import express from "express";
import { protectRoute } from "../middleware/protectRoute.js";
import { authorize, validateTicketId, sanitizeInput } from "../middleware/authorization.js";
import {
  getAllTickets,
  getTicketDetailsAdmin,
  assignTicketToEngineer,
  closeTicketPermanently,
  getAllEngineers,
  getEngineerPerformance,
  toggleEngineerAvailability,
  deleteEngineer,
  getDashboardStatistics,
  verifyProof,
  addPublicCommentAdmin,
  getBillingTickets,
  issueTicketInvoice,
  markInvoicePaid,
  getProofQueue,
  getReportOverview,
} from "../controllers/boss.controller.js";

const bossRouter = express.Router();

// All routes require authentication
bossRouter.use(protectRoute);

// Only boss can access these routes
bossRouter.use(authorize("boss", "sp_admin", "sp_manager", "companyAdmin"));

// ============= TICKET MANAGEMENT =============
// Get all tickets with filters
bossRouter.get("/tickets", getAllTickets);

// Get single ticket details
bossRouter.get("/tickets/:ticketId", validateTicketId, getTicketDetailsAdmin);

// Assign ticket to engineer
bossRouter.post("/tickets/:ticketId/assign", validateTicketId, assignTicketToEngineer);

// Close ticket permanently
bossRouter.post("/tickets/:ticketId/close", validateTicketId, closeTicketPermanently);

// Add comment as admin
bossRouter.post("/tickets/:ticketId/comments", validateTicketId, sanitizeInput, addPublicCommentAdmin);

// ============= ENGINEER MANAGEMENT =============
// Get all engineers
bossRouter.get("/engineers", getAllEngineers);

// Get engineer performance details
bossRouter.get("/engineers/:engineerId/performance", getEngineerPerformance);

// Toggle engineer availability
bossRouter.put(
  "/engineers/:engineerId/availability",
  toggleEngineerAvailability
);

// Delete (deactivate) engineer
bossRouter.delete("/engineers/:engineerId", deleteEngineer);
// Fallback for environments that block DELETE
bossRouter.post("/engineers/:engineerId/delete", deleteEngineer);

// ============= PROOF VERIFICATION =============
bossRouter.get("/proofs", getProofQueue);

// Verify uploaded proof
bossRouter.put("/proofs/:proofId/verify", verifyProof);

// ============= BILLING =============
bossRouter.get("/billing", getBillingTickets);
bossRouter.post("/tickets/:ticketId/invoice", validateTicketId, issueTicketInvoice);
bossRouter.post("/tickets/:ticketId/payment", validateTicketId, markInvoicePaid);

// ============= ANALYTICS & DASHBOARD =============
// Get dashboard statistics
bossRouter.get("/dashboard/statistics", getDashboardStatistics);
bossRouter.get("/reports/overview", getReportOverview);

export default bossRouter;
