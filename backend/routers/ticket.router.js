import express from "express";
import {
  createTicket,
  getUserTickets,
  getSingleTicket,   // ✅ ADD THIS
  deleteTicket,
  acknowledgeTicket,
  closeTicket,
  startWork,
  addComment,        // ✅ ADD THIS (frontend use kare che)
} from "../controllers/ticket.controller.js";

import { protectRoute } from "../middleware/protectRoute.js";

const router = express.Router();

// Create ticket
router.post("/create", protectRoute, createTicket);

// Get logged in user tickets
router.get("/my", protectRoute, getUserTickets);

// ✅ GET SINGLE TICKET (VERY IMPORTANT)
router.get("/:id", protectRoute, getSingleTicket);

// Add comment
router.post("/:id/comment", protectRoute, addComment);

// Start work
router.put("/:id/start", protectRoute, startWork);

// Close ticket
router.put("/:id/close", protectRoute, closeTicket);

// Acknowledge
router.put("/:id/acknowledge", protectRoute, acknowledgeTicket);

// Delete
router.delete("/:id", protectRoute, deleteTicket);

export default router;