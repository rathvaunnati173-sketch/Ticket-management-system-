import express from "express";
import {
  registerCompany,
  initializeServiceProvider,
  spLogin,
  spLogout,
  spAuthCheck,
  addStaffMember,
  getAllStaff,
  updateStaffStatus,
} from "../controllers/auth.sp.controller.js";
import {
  spAuth,
  requireSPAdmin,
  requireSPManagerOrAdmin,
} from "../middleware/portalAuth.js";

const router = express.Router();

// Public routes
router.post("/register", registerCompany); // New company registration (frontend matching)
router.post("/initialize", initializeServiceProvider);
router.post("/login", spLogin);

// Protected routes
// Logout should always succeed (even if token is missing/expired) so the cookie can be cleared.
router.post("/logout", spLogout);
router.get("/auth-check", spAuth, spAuthCheck);

// Staff management routes (Admin/Manager)
router.post("/staff", spAuth, requireSPManagerOrAdmin, addStaffMember);
router.get("/staff", spAuth, requireSPManagerOrAdmin, getAllStaff);

// Admin only routes
router.patch("/staff/:staffId/status", spAuth, requireSPAdmin, updateStaffStatus);

export default router;
