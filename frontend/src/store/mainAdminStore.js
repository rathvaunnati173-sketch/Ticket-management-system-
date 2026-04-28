import { create } from "zustand";
import toast from "react-hot-toast";
import api, { isUnauthorizedError } from "../lib/api.js";

export const useMainAdminStore = create((set) => ({
  billingTickets: [],
  submittedPayments: [],
  proofTickets: [],
  allTickets: [],
  allTicketsPagination: null,
  companies: [],
  allUsers: [],
  allUsersPagination: null,
  reports: null,
  lastRegisteredCompany: null,
  isLoading: false,
  error: null,

  fetchBillingTickets: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get("/main-admin/billing/tickets");
      set({
        billingTickets: response.data.tickets || [],
        isLoading: false,
      });
      return response.data.tickets || [];
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error fetching billing tickets",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error fetching billing tickets");
      }
      return [];
    }
  },

  generateBilling: async (ticketId, payload) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.put(`/main-admin/generate-billing/${ticketId}`, payload);
      set({ isLoading: false });
      toast.success(response.data?.message || "Billing generated");
      return response.data?.ticket;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error generating billing",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error generating billing");
      }
      throw error;
    }
  },

  fetchSubmittedPayments: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get("/main-admin/payments/submitted");
      set({
        submittedPayments: response.data.tickets || [],
        isLoading: false,
      });
      return response.data.tickets || [];
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error fetching payments",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error fetching payments");
      }
      return [];
    }
  },

  fetchProofTickets: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get("/main-admin/proofs");
      set({
        proofTickets: response.data.tickets || [],
        isLoading: false,
      });
      return response.data.tickets || [];
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error fetching engineer proofs",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error fetching engineer proofs");
      }
      return [];
    }
  },

  verifyPayment: async (ticketId) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.put(`/main-admin/verify-payment/${ticketId}`);
      set({ isLoading: false });
      toast.success(response.data?.message || "Payment verified");
      return response.data?.ticket;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error verifying payment",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error verifying payment");
      }
      throw error;
    }
  },

  fetchReports: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get("/main-admin/reports", { params });
      set({
        reports: response.data?.report || null,
        isLoading: false,
      });
      return response.data?.report || null;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error fetching reports",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error fetching reports");
      }
      return null;
    }
  },

  getTicketDetails: async (ticketId) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get(`/main-admin/tickets/${ticketId}`);
      set({ isLoading: false });
      return response.data?.ticket || null;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error fetching ticket details",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error fetching ticket details");
      }
      throw error;
    }
  },

  fetchAllTickets: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get("/main-admin/tickets", { params });
      set({
        allTickets: response.data?.tickets || [],
        allTicketsPagination: response.data?.pagination || null,
        isLoading: false,
      });
      return response.data?.tickets || [];
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error fetching tickets",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error fetching tickets");
      }
      return [];
    }
  },

  fetchCompanies: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get("/main-admin/companies", { params });
      set({
        companies: response.data?.companies || [],
        isLoading: false,
      });
      return response.data?.companies || [];
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error fetching companies",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error fetching companies");
      }
      return [];
    }
  },

  fetchAllUsers: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get("/main-admin/users", { params });
      set({
        allUsers: response.data?.users || [],
        allUsersPagination: response.data?.pagination || null,
        isLoading: false,
      });
      return response.data?.users || [];
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error fetching users",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error fetching users");
      }
      return [];
    }
  },

  deactivateUser: async (userId) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.put(`/main-admin/users/${userId}/deactivate`);
      set({ isLoading: false });
      toast.success(response.data?.message || "User deactivated");
      return response.data?.user || null;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error deactivating user",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error deactivating user");
      }
      throw error;
    }
  },

  bulkDeactivateUsers: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.put("/main-admin/users/bulk-deactivate", payload);
      set({ isLoading: false });
      toast.success(response.data?.message || "Users updated");
      return response.data || null;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error updating users",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error updating users");
      }
      throw error;
    }
  },

  deactivateCompany: async (companyId, options = {}) => {
    const cascade = Boolean(options?.cascade);
    set({ isLoading: true, error: null });
    try {
      const response = await api.put(`/main-admin/companies/${companyId}/deactivate`, null, {
        params: cascade ? { cascade: 1 } : {},
      });
      set({ isLoading: false });
      toast.success(response.data?.message || "Company deactivated");
      return response.data?.company || null;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error deactivating company",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error deactivating company");
      }
      throw error;
    }
  },

  bulkDeactivateCompanies: async (keepCompanyNames, options = {}) => {
    const cascade = Boolean(options?.cascade);
    set({ isLoading: true, error: null });
    try {
      const response = await api.put(
        "/main-admin/companies/bulk-deactivate",
        { keepCompanyNames },
        { params: cascade ? { cascade: 1 } : {} }
      );
      set({ isLoading: false });
      toast.success(response.data?.message || "Companies updated");
      return response.data || null;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error updating companies",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error updating companies");
      }
      throw error;
    }
  },

  registerCompany: async (payload) => {
    set({ isLoading: true, error: null, lastRegisteredCompany: null });
    try {
      const response = await api.post("/main-admin/companies", payload);
      set({ isLoading: false, lastRegisteredCompany: response.data || null });
      toast.success(response.data?.message || "Company registered");
      return response.data;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error registering company",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error registering company");
      }
      throw error;
    }
  },

  resendCompanyAdminSetupLink: async (companyAdminEmail) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post("/main-admin/companies/resend-setup", {
        companyAdminEmail,
      });
      set((state) => ({
        isLoading: false,
        lastRegisteredCompany: state.lastRegisteredCompany
          ? { ...state.lastRegisteredCompany, setupLink: response.data?.setupLink }
          : { setupLink: response.data?.setupLink },
      }));
      toast.success(response.data?.message || "Setup link sent");
      return response.data;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error resending setup link",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error resending setup link");
      }
      throw error;
    }
  },

  updateCompanyLogo: async (companyId, fileOrUrl) => {
    set({ isLoading: true, error: null });
    try {
      const isFile = typeof File !== "undefined" && fileOrUrl instanceof File;

      const payload = isFile
        ? (() => {
            const formData = new FormData();
            formData.append("logo", fileOrUrl);
            return formData;
          })()
        : { companyLogoUrl: String(fileOrUrl || "").trim() };

      const response = await api.put(`/main-admin/companies/${companyId}/logo`, payload);
      set({ isLoading: false });
      toast.success(response.data?.message || "Company logo updated");
      return response.data?.company || null;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error updating company logo",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error updating company logo");
      }
      throw error;
    }
  },
}));
