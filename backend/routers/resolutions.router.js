import express from "express";
import { protectRoute } from "../middleware/protectRoute.js";
import { mainAdminOnly, protect } from "../middleware/mainAdminAuth.js";
import { getResolutionsByCompany } from "../controllers/resolution.controller.js";

const resolutionsRouter = express.Router();

resolutionsRouter.use(protectRoute);
resolutionsRouter.use(protect);
resolutionsRouter.use(mainAdminOnly);

resolutionsRouter.get("/company/:companyId", getResolutionsByCompany);

export default resolutionsRouter;

