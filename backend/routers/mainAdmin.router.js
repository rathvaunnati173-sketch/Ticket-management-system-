import express from "express";
import { protectRoute } from "../middleware/protectRoute.js";
import { validateTicketId } from "../middleware/authorization.js";
import { mainAdminOnly, protect } from "../middleware/mainAdminAuth.js";
import { uploadCompanyLogo } from "../middleware/fileUpload.js";
import {
  registerCompanyByMainAdmin,
  resendCompanyAdminSetupLink,
  updateCompanyLogoByMainAdmin,
} from "../controllers/mainAdmin.company.controller.js";
import {
  generateBilling,
  getBillingManagementTickets,
  getMainAdminCompanies,
  getMainAdminReports,
  getMainAdminTickets,
  getMainAdminTicketDetails,
  getMainAdminProofs,
  getSubmittedPayments,
  deactivateMainAdminCompany,
  bulkDeactivateMainAdminCompanies,
  getMainAdminUsers,
  deactivateMainAdminUser,
  bulkDeactivateMainAdminUsers,
  verifyPayment,
} from "../controllers/mainAdmin.controller.js";

const mainAdminRouter = express.Router();

mainAdminRouter.use(protectRoute);
mainAdminRouter.use(protect);
mainAdminRouter.use(mainAdminOnly);

mainAdminRouter.get("/billing/tickets", getBillingManagementTickets);
mainAdminRouter.put("/generate-billing/:ticketId", validateTicketId, generateBilling);
mainAdminRouter.get("/payments/submitted", getSubmittedPayments);
mainAdminRouter.get("/proofs", getMainAdminProofs);
mainAdminRouter.put("/verify-payment/:ticketId", validateTicketId, verifyPayment);
mainAdminRouter.get("/reports", getMainAdminReports);
mainAdminRouter.get("/tickets/:ticketId", validateTicketId, getMainAdminTicketDetails);
mainAdminRouter.get("/tickets", getMainAdminTickets);
mainAdminRouter.get("/companies", getMainAdminCompanies);
mainAdminRouter.put("/companies/:companyId/deactivate", deactivateMainAdminCompany);
mainAdminRouter.put("/companies/bulk-deactivate", bulkDeactivateMainAdminCompanies);
mainAdminRouter.get("/users", getMainAdminUsers);
mainAdminRouter.put("/users/:userId/deactivate", deactivateMainAdminUser);
mainAdminRouter.put("/users/bulk-deactivate", bulkDeactivateMainAdminUsers);
mainAdminRouter.post("/companies", uploadCompanyLogo.single("logo"), registerCompanyByMainAdmin);
mainAdminRouter.put("/companies/:companyId/logo", uploadCompanyLogo.single("logo"), updateCompanyLogoByMainAdmin);
mainAdminRouter.post("/companies/resend-setup", resendCompanyAdminSetupLink);

export default mainAdminRouter;
