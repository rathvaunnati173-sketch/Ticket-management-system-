import { create } from "zustand";
import toast from "react-hot-toast";
import api, { isUnauthorizedError } from "../lib/api.js";

export const useTicketStore = create((set, get) => ({
  // State
  tickets: [],
  currentTicket: null,
  statistics: null,
  isLoading: false,
  error: null,

  // Create Ticket
  createTicket: async (ticketData) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post("/user/tickets/create", ticketData);
      set((state) => ({
        tickets: [response.data.ticket, ...state.tickets],
        isLoading: false,
      }));
      toast.success("Ticket created successfully!");
      return response.data.ticket;
    } catch (error) {
      const apiMessage = error.response?.data?.message;
      const apiErrors = Array.isArray(error.response?.data?.errors)
        ? error.response.data.errors.filter(Boolean)
        : [];
      const combinedMessage = apiErrors.length ? apiErrors.join(", ") : apiMessage;
      set({
        error: combinedMessage || "Error creating ticket",
        isLoading: false,
      });
      toast.error(combinedMessage || "Error creating ticket");
      throw error;
    }
  },

  // Fetch User Tickets
  fetchUserTickets: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get("/user/tickets/my-tickets");
      set({
        tickets: response.data.tickets || [],
        isLoading: false,
      });
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error fetching tickets",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error fetching tickets");
      }
    }
  },


  // Get Ticket Details
  getTicketDetails: async (ticketId) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get(`/user/tickets/${ticketId}`);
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

  // Add Comment
  addComment: async (ticketId, commentData) => {
    set({ isLoading: true, error: null });
    try {
      const payload =
        typeof commentData === "string"
          ? { text: commentData }
          : { text: commentData?.text || commentData?.comment || "" };

      await api.post(`/user/tickets/${ticketId}/comments`, payload);
      const detailsResponse = await api.get(`/user/tickets/${ticketId}`);
      set({
        currentTicket: detailsResponse.data.ticket,
        isLoading: false,
      });
      toast.success("Comment added successfully!");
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

  // Acknowledge Ticket
  acknowledgeTicket: async (ticketId) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post(`/user/tickets/${ticketId}/acknowledge`);
      set({
        currentTicket: response.data.ticket,
        isLoading: false,
      });
      toast.success("Ticket acknowledged!");
      return response.data.ticket;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error acknowledging ticket",
        isLoading: false,
      });
      toast.error(error.response?.data?.message || "Error acknowledging ticket");
      throw error;
    }
  },

  // Rate Engineer
  rateEngineer: async (ticketId, rating) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post(`/user/tickets/${ticketId}/rate`, {
        rating,
      });
      set((state) => ({
        tickets: state.tickets.map((ticket) =>
          ticket._id === ticketId ? response.data.ticket : ticket
        ),
        currentTicket:
          state.currentTicket?._id === ticketId ? response.data.ticket : state.currentTicket,
        isLoading: false,
      }));
      toast.success("Rating submitted!");
      return response.data.ticket;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error submitting rating",
        isLoading: false,
      });
      toast.error(error.response?.data?.message || "Error submitting rating");
      throw error;
    }
  },

  // Fetch user ticket statistics
  fetchMyStatistics: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get("/user/tickets/statistics");
      set({
        statistics: response.data.statistics || null,
        isLoading: false,
      });
      return response.data.statistics;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error fetching ticket statistics",
        isLoading: false,
      });
      if (!isUnauthorizedError(error)) {
        toast.error(error.response?.data?.message || "Error fetching ticket statistics");
      }
      return null;
    }
  },

  confirmTicket: async (ticketId) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.put(`/user/tickets/confirm/${ticketId}`);
      set({
        currentTicket: response.data.ticket,
        isLoading: false,
      });
      toast.success("Ticket confirmed successfully");
      return response.data.ticket;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error confirming ticket",
        isLoading: false,
      });
      toast.error(error.response?.data?.message || "Error confirming ticket");
      throw error;
    }
  },

  reopenTicket: async (ticketId, comment = "") => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.put(`/user/tickets/reopen/${ticketId}`, { comment });
      set({
        currentTicket: response.data.ticket,
        isLoading: false,
      });
      toast.success("Ticket reopened");
      return response.data.ticket;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error reopening ticket",
        isLoading: false,
      });
      toast.error(error.response?.data?.message || "Error reopening ticket");
      throw error;
    }
  },

  submitPayment: async (ticketId, transactionId, paymentScreenshotFile) => {
    set({ isLoading: true, error: null });
    try {
      const formData = new FormData();
      formData.append("transactionId", transactionId);
      formData.append("paymentScreenshot", paymentScreenshotFile);

      const response = await api.post(`/user/tickets/pay/${ticketId}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      set({
        currentTicket: response.data.ticket,
        isLoading: false,
      });
      toast.success("Payment submitted successfully");
      return response.data.ticket;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error submitting payment",
        isLoading: false,
      });
      toast.error(error.response?.data?.message || "Error submitting payment");
      throw error;
    }
  },

  // Delete Ticket
  deleteTicket: async (ticketId) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.delete(`/user/tickets/${ticketId}`);

      set((state) => ({
        tickets: state.tickets.filter((ticket) => ticket._id !== ticketId),
        currentTicket:
          state.currentTicket?._id === ticketId ? null : state.currentTicket,
        isLoading: false,
      }));

      toast.success(response.data?.message || "Ticket deleted successfully!");
      return { success: true };
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error deleting ticket",
        isLoading: false,
      });
      toast.error(error.response?.data?.message || "Error deleting ticket");
      throw error;
    }
  },

  // Clear Current Ticket
  clearCurrentTicket: () => {
    set({ currentTicket: null });
  },
}));
