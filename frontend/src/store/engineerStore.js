import { create } from "zustand";
import toast from "react-hot-toast";
import api, { isUnauthorizedError } from "../lib/api.js";

export const useEngineerStore = create((set, get) => ({
  tickets: [],
  assignedTickets: [],
  currentTicket: null,
  statistics: null,
  isLoading: false,
  isFetching: false,
  isUpdatingStatus: false,
  isUploadingProof: false,
  error: null,

  fetchAssignedTickets: async (filters = {}) => {
    set({ isLoading: true, isFetching: true, error: null });
    try {
      const response = await api.get("/engineer/tickets/assigned-tickets", {
        params: filters,
      });
      const tickets = response.data.tickets || [];
      set({
        tickets,
        assignedTickets: tickets,
        isLoading: false,
        isFetching: false,
      });
      return tickets;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error fetching tickets",
        isLoading: false,
        isFetching: false,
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
      const response = await api.get(`/engineer/tickets/${ticketId}/details`);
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

  startWork: async (ticketId) => {
    set({ isLoading: true, isUpdatingStatus: true, error: null });
    try {
      await api.post(`/engineer/tickets/${ticketId}/start`);
      const detailsResponse = await api.get(`/engineer/tickets/${ticketId}/details`);
      set({
        currentTicket: detailsResponse.data.ticket,
        isLoading: false,
        isUpdatingStatus: false,
      });
      toast.success("Work started on ticket");
      return detailsResponse.data.ticket;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error starting work",
        isLoading: false,
        isUpdatingStatus: false,
      });
      toast.error(error.response?.data?.message || "Error starting work");
      throw error;
    }
  },

  updateStatus: async (ticketId, newStatus, reason = "", engineerComment = "") => {
    set({ isLoading: true, isUpdatingStatus: true, error: null });
    try {
      await api.put(`/engineer/tickets/${ticketId}/status`, {
        newStatus,
        reason,
        engineerComment,
      });
      const detailsResponse = await api.get(`/engineer/tickets/${ticketId}/details`);
      set({
        currentTicket: detailsResponse.data.ticket,
        isLoading: false,
        isUpdatingStatus: false,
      });
      toast.success(`Status updated to ${newStatus}`);
      return detailsResponse.data.ticket;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error updating status",
        isLoading: false,
        isUpdatingStatus: false,
      });
      toast.error(error.response?.data?.message || "Error updating status");
      throw error;
    }
  },

  uploadProof: async (ticketId, fileOrFormData, description = "") => {
    set({ isLoading: true, isUploadingProof: true, error: null });
    try {
      const formData =
        fileOrFormData instanceof FormData
          ? fileOrFormData
          : (() => {
              const fd = new FormData();
              fd.append("proof", fileOrFormData);
              if (description) {
                fd.append("description", description);
              }
              return fd;
            })();

      await api.post(`/engineer/tickets/${ticketId}/proof`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const detailsResponse = await api.get(`/engineer/tickets/${ticketId}/details`);
      set({
        currentTicket: detailsResponse.data.ticket,
        isLoading: false,
        isUploadingProof: false,
      });
      toast.success("Proof uploaded successfully");
      return detailsResponse.data.ticket;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error uploading proof",
        isLoading: false,
        isUploadingProof: false,
      });
      toast.error(error.response?.data?.message || "Error uploading proof");
      throw error;
    }
  },

  deleteProof: async (ticketId, proofId) => {
    set({ isLoading: true, error: null });
    try {
      await api.delete(`/engineer/tickets/${ticketId}/proof/${proofId}`);
      const detailsResponse = await api.get(`/engineer/tickets/${ticketId}/details`);
      set({
        currentTicket: detailsResponse.data.ticket,
        isLoading: false,
      });
      toast.success("Proof deleted successfully");
      return detailsResponse.data.ticket;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error deleting proof",
        isLoading: false,
      });
      toast.error(error.response?.data?.message || "Error deleting proof");
      throw error;
    }
  },

  addInternalComment: async (ticketId, comment) => {
    set({ isLoading: true, error: null });
    try {
      await api.post(`/engineer/tickets/${ticketId}/internal-comment`, {
        text: comment,
      });
      const detailsResponse = await api.get(`/engineer/tickets/${ticketId}/details`);
      set({
        currentTicket: detailsResponse.data.ticket,
        isLoading: false,
      });
      toast.success("Internal comment added");
      return detailsResponse.data.ticket;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error adding comment",
        isLoading: false,
      });
      toast.error(error.response?.data?.message || "Error adding comment");
      throw error;
    }
  },

  reassignTicket: async (ticketId, newEngineerId, reason = "") => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post(`/engineer/tickets/${ticketId}/reassign`, {
        newEngineerId,
        reason,
      });
      set({
        currentTicket: response.data.ticket,
        isLoading: false,
      });
      toast.success("Ticket reassigned");
      return response.data.ticket;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error reassigning ticket",
        isLoading: false,
      });
      toast.error(error.response?.data?.message || "Error reassigning ticket");
      throw error;
    }
  },

  getStatistics: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get("/engineer/tickets/statistics");
      const statistics = response.data.statistics || null;
      set({
        statistics,
        isLoading: false,
      });
      return statistics;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error fetching statistics",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error fetching statistics");
      }
      return null;
    }
  },

  fetchEngineers: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get("/boss/engineers");
      set({ isLoading: false });
      return response.data.engineers || [];
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error fetching engineers",
        isLoading: false,
      });
      return [];
    }
  },

  clearCurrentTicket: () => {
    set({ currentTicket: null });
  },
}));
