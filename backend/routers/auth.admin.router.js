import express from "express";
import {
  adminSignup,
  adminLogin,
  adminLogout,
  adminAuthCheck
} from "../controllers/auth.admin.controller.js";

const router = express.Router();

router.post("/signup", adminSignup);
router.post("/login", adminLogin);
router.post("/logout", adminLogout);

// ✅ NEW ROUTE
router.get("/authCheck", adminAuthCheck);

export default router;
