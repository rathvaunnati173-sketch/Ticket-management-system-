import express from "express";
import {
  userLogin,
  userLogout,
  userSignup,
  authCheck,
  updateUserProfile,
  validateEngineerPasswordSetupToken,
  engineerSetPassword,
  validateCompanyAdminPasswordSetupToken,
  companyAdminSetPassword,
} from "../controllers/auth.user.controller.js";
import { protectRoute } from "../middleware/protectRoute.js";

const router = express.Router();

router.post("/signup", userSignup);
router.post("/login", userLogin);
router.post("/logout", userLogout);
router.get("/engineer/password-setup/validate", validateEngineerPasswordSetupToken);
router.post("/engineer/set-password", engineerSetPassword);
router.get("/company-admin/password-setup/validate", validateCompanyAdminPasswordSetupToken);
router.post("/company-admin/set-password", companyAdminSetPassword);
router.get("/authCheck", protectRoute, authCheck);
router.put("/profile", protectRoute, updateUserProfile);

export default router;
