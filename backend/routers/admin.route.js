import express from "express";
import {
  getAllTickets,
  getAllUsers,
  getTicketsByUser,
  updateTicketStatus,
  assignTicketToEngineer,
  authCheck,
  getAllEngineers,
  deleteTicket,
  deleteUser,
  updateTicketPriority,
} from "../controllers/admin.controller.js";

import { protectRoute } from "../middleware/protectRoute.js"; // ✅ ADD THIS

const router = express.Router();

// Get all tickets (admin only)
router.get(
  "/all-tickets",
  protectRoute,   // ✅ ADDED
  getAllTickets
);

// Get all users (admin only)
router.get(
  "/all-users",
  protectRoute,   // ✅ ADDED
  getAllUsers
);

router.get(
  "/all-engineers",
  protectRoute,   // ✅ ADDED
  getAllEngineers
);

// Get tickets for the logged-in user
router.get(
  "/:userId/tickets",
  protectRoute,   // ✅ ADDED
  getTicketsByUser
);

// Update ticket status (admin only)
router.patch(
  "/:ticketId/status",
  protectRoute,   // ✅ ADDED
  updateTicketStatus
);

router.patch(
  "/assigned-ticket",
  protectRoute,   // ✅ ADDED
  assignTicketToEngineer
);

router.patch(
  "/:ticketId/priority",
  protectRoute,   // ✅ ADDED
  updateTicketPriority
);

router.delete(
  "/delete/:ticketId",
  protectRoute,   // ✅ ADDED
  deleteTicket
);

router.delete(
  "/delete-user/:userId",
  protectRoute,   // ✅ ADDED
  deleteUser
);

export default router;
