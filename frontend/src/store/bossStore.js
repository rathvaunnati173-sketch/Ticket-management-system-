import { create } from "zustand";
import toast from "react-hot-toast";
import api, { isUnauthorizedError } from "../lib/api.js";

export const useBossStore = create((set, get) => ({
  tickets: [],
  currentTicket: null,
  engineers: [],
  stats: null,
  billingRecords: [],
  proofQueue: [],
  reportOverview: null,
  isLoading: false,
  error: null,

  fetchAllTickets: async (filters = {}) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get("/boss/tickets", { params: filters });
      set({
        tickets: response.data.tickets || [],
        isLoading: false,
      });
      return response.data.tickets || [];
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

  getTicketDetails: async (ticketId) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get(`/boss/tickets/${ticketId}`);
      set({
        currentTicket: response.data.ticket,
        isLoading: false,
      });
      return response.data.ticket;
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

  assignTicket: async (ticketId, engineerId, reason = "") => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post(`/boss/tickets/${ticketId}/assign`, {
        engineerId,
        reason,
      });
      set({
        currentTicket: response.data.ticket,
        isLoading: false,
      });
      toast.success("Ticket assigned successfully");
      return response.data.ticket;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error assigning ticket",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error assigning ticket");
      }
      throw error;
    }
  },

  closeTicket: async (ticketId, closureReason = "") => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post(`/boss/tickets/${ticketId}/close`, {
        closureReason,
      });
      set({
        currentTicket: response.data.ticket,
        isLoading: false,
      });
      toast.success("Ticket closed");
      return response.data.ticket;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error closing ticket",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error closing ticket");
      }
      throw error;
    }
  },

  addPublicComment: async (ticketId, text) => {
    set({ isLoading: true, error: null });
    try {
      await api.post(`/boss/tickets/${ticketId}/comments`, { text });
      const detailsResponse = await api.get(`/boss/tickets/${ticketId}`);
      set({
        currentTicket: detailsResponse.data.ticket,
        isLoading: false,
      });
      toast.success("Comment added");
      return detailsResponse.data.ticket;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error adding comment",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error adding comment");
      }
      throw error;
    }
  },

  fetchEngineers: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get("/boss/engineers");
      const engineers = response.data.engineers || [];
      set({
        engineers,
        isLoading: false,
      });
      return engineers;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error fetching engineers",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error fetching engineers");
      }
      return [];
    }
  },

  createEngineer: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post("/company/add-engineer", payload);
      set({ isLoading: false });
      toast.success(response.data?.message || "Engineer created successfully");
      return response.data;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error creating engineer",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error creating engineer");
      }
      throw error;
    }
  },

  updateEngineerAvailability: async (engineerId) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.put(`/boss/engineers/${engineerId}/availability`);
      const updatedEngineer = response.data.engineer;
      set((state) => ({
        engineers: state.engineers.map((engineer) =>
          engineer._id === engineerId
            ? {
                ...engineer,
                ...updatedEngineer,
                stats:
                  updatedEngineer?.stats ||
                  updatedEngineer?.engineerStats ||
                  engineer?.stats,
              }
            : engineer
        ),
        isLoading: false,
      }));
      toast.success(response.data.message || "Engineer availability updated");
      return updatedEngineer;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error updating availability",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error updating availability");
      }
      throw error;
    }
  },

  deleteEngineer: async (engineerId) => {
    set({ isLoading: true, error: null });
    try {
      let response;
      try {
        response = await api.delete(`/boss/engineers/${engineerId}`);
      } catch (primaryError) {
        const message = primaryError?.response?.data?.message || "";
        const isNotFound = primaryError?.response?.status === 404 || /route not found/i.test(message);
        if (!isNotFound) throw primaryError;
        response = await api.post(`/boss/engineers/${engineerId}/delete`);
      }
      set((state) => ({
        engineers: (state.engineers || []).filter((eng) => eng._id !== engineerId),
        isLoading: false,
      }));
      toast.success(response.data?.message || "Engineer deleted successfully");
      return { success: true };
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error deleting engineer",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error deleting engineer");
      }
      return { success: false };
    }
  },

  updateTicketPriority: async () => {
    toast.error("Ticket priority update endpoint is not available in current boss routes.");
    return { success: false };
  },

  fetchStats: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get("/boss/dashboard/statistics");
      set({
        stats: response.data.statistics || null,
        isLoading: false,
      });
      return response.data.statistics;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error fetching stats",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error fetching stats");
      }
      return null;
    }
  },

  fetchBillingRecords: async (filters = {}) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get("/boss/billing", { params: filters });
      set({
        billingRecords: response.data.billing || [],
        isLoading: false,
      });
      return response.data.billing || [];
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error fetching billing records",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error fetching billing records");
      }
      return [];
    }
  },

  issueInvoice: async (ticketId, payload) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post(`/boss/tickets/${ticketId}/invoice`, payload);
      set({ isLoading: false });
      toast.success(response.data.message || "Invoice issued");
      return response.data;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error issuing invoice",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error issuing invoice");
      }
      throw error;
    }
  },

  markInvoicePaid: async (ticketId, payload = {}) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post(`/boss/tickets/${ticketId}/payment`, payload);
      set({ isLoading: false });
      toast.success(response.data.message || "Payment marked as paid");
      return response.data;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error updating payment",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error updating payment");
      }
      throw error;
    }
  },

  fetchProofQueue: async (filters = {}) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get("/boss/proofs", { params: filters });
      set({
        proofQueue: response.data.proofs || [],
        isLoading: false,
      });
      return response.data.proofs || [];
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error fetching proof queue",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error fetching proof queue");
      }
      return [];
    }
  },

  verifyProofById: async (proofId, verificationNotes = "") => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.put(`/boss/proofs/${proofId}/verify`, {
        verificationNotes,
      });
      set({ isLoading: false });
      toast.success(response.data.message || "Proof verified");
      return response.data;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error verifying proof",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error verifying proof");
      }
      throw error;
    }
  },

  fetchReportOverview: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get("/boss/reports/overview");
      set({
        reportOverview: response.data.report || null,
        isLoading: false,
      });
      return response.data.report;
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

  clearCurrentTicket: () => {
    set({ currentTicket: null });
  },
}));
