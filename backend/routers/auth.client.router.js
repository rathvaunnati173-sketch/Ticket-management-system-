import express from "express";
import {
  registerCompany,
  clientLogin,
  clientLogout,
  clientAuthCheck,
  addEmployee,
  getCompanyEmployees,
} from "../controllers/auth.client.controller.js";
import {
  clientAuth,
  requireClientAdmin,
} from "../middleware/portalAuth.js";

const router = express.Router();

// Public routes
router.post("/register-company", registerCompany);
router.post("/login", clientLogin);

// Protected routes
router.post("/logout", clientAuth, clientLogout);
router.get("/auth-check", clientAuth, clientAuthCheck);

// Company admin routes
router.post("/employees", clientAuth, requireClientAdmin, addEmployee);
router.get("/employees", clientAuth, requireClientAdmin, getCompanyEmployees);

export default router;
