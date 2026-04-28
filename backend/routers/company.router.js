import express from "express";
import { companyAdminSignup } from "../controllers/auth.user.controller.js";
import { addEngineerByCompanyAdmin } from "../controllers/company.controller.js";
import { protectRoute } from "../middleware/protectRoute.js";
import { requireRole } from "../middleware/roleProtection.js";

const companyRouter = express.Router();

// Public: company admin registration
companyRouter.post("/register", companyAdminSignup);

// Protected: only companyAdmin can add engineer
companyRouter.post("/add-engineer", protectRoute, requireRole("companyAdmin"), addEngineerByCompanyAdmin);

export default companyRouter;
