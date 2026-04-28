import { create } from "zustand";
import toast from "react-hot-toast";
import api from "../lib/api.js";

const persistCompanyContext = (user) => {
  try {
    const companyName = String(user?.company?.name || user?.companyName || "").trim();
    const companyLogo = String(user?.company?.logo || user?.companyLogo || "").trim();
    if (companyName) localStorage.setItem("sdms_companyName", companyName);
    else localStorage.removeItem("sdms_companyName");

    if (companyLogo) localStorage.setItem("sdms_companyLogo", companyLogo);
    else localStorage.removeItem("sdms_companyLogo");
  } catch {
    // ignore storage errors
  }
};

const clearCompanyContext = () => {
  try {
    localStorage.removeItem("sdms_companyName");
    localStorage.removeItem("sdms_companyLogo");
  } catch {
    // ignore storage errors
  }
};

export const useAuthStore = create((set, get) => ({
  // User state
  user: null,
  isAuthenticated: false,
  error: null,
  isLoading: false,
  isCheckingAuth: true,
  message: null,

  // User Registration
  registerUser: async (name, email, phone, password) => {
    set({ isLoading: true, error: null });
    try {
      await api.post("/auth/user/signup", {
        name,
        email,
        phone,
        password,
      });
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
      toast.success("Account created successfully!");
      return { success: true };
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error signing up",
        isLoading: false,
      });
      toast.error(error.response?.data?.message || "Error signing up");
      return { success: false };
    }
  },

  // User Login
  loginUser: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const shouldTryNextEndpoint = (err) => {
        const status = err?.response?.status;
        const message = String(err?.response?.data?.message || "");

        // If the backend tells us password setup is required, surface it to the user.
        // Trying other endpoints would hide the real reason and often ends up as
        // "Invalid email or password".
        if (status === 403 && /password setup required/i.test(message)) {
          return false;
        }

        return (
          status === 400 ||
          status === 401 ||
          /invalid email or password/i.test(message) ||
          /unauthorized/i.test(message)
        );
      };

      // Prefer SP portal login first so service-provider roles (company admin/engineer/boss)
      // receive populated company details (logo, companyType, etc.).
      const endpoints = ["/sp/auth/login", "/auth/user/login", "/auth/admin/login"];

      let response = null;
      let lastError = null;

      for (const endpoint of endpoints) {
        try {
          response = await api.post(endpoint, { email, password });
          lastError = null;
          break;
        } catch (err) {
          lastError = err;
          if (!shouldTryNextEndpoint(err)) {
            throw err;
          }
        }
      }

      if (!response && lastError) throw lastError;

      set({
        user: response.data.user,
        isAuthenticated: true,
        isLoading: false,
      });
      persistCompanyContext(response.data.user);
      toast.success("Logged in successfully!");
      return { success: true, user: response.data.user };
    } catch (error) {
      const rawMessage = error.response?.data?.message || "Error logging in";
      const status = error?.response?.status;
      const normalizedMessage =
        status === 401 || status === 404
          ? /admin not found/i.test(String(rawMessage))
            ? "Invalid email or password"
            : rawMessage
          : rawMessage;

      set({
        error: normalizedMessage,
        isLoading: false,
      });
      toast.error(normalizedMessage);
      return { success: false };
    }
  },

  // Company Registration
  registerCompany: async (companyData) => {
    set({ isLoading: true, error: null });
    try {
      await api.post("/company/register", companyData);
      set({
        isLoading: false,
      });
      toast.success("Company admin registered successfully!");
      return { success: true };
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error registering company",
        isLoading: false,
      });
      toast.error(error.response?.data?.message || "Error registering company");
      return { success: false };
    }
  },

  // Company Login
  loginCompany: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post("/sp/auth/login", {
        email,
        password,
      });
      set({
        user: response.data.user,
        isAuthenticated: true,
        isLoading: false,
      });
      persistCompanyContext(response.data.user);
      toast.success("Logged in successfully!");
      return { success: true, user: response.data.user };
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error logging in",
        isLoading: false,
      });
      toast.error(error.response?.data?.message || "Error logging in");
      return { success: false };
    }
  },

  // Logout
  logout: async () => {
    set({ isLoading: true, error: null });
    try {
      const user = get().user;
      const endpoints =
        user?.portal === "service_provider"
          ? ["/sp/auth/logout", "/auth/user/logout"]
          : ["/auth/user/logout", "/sp/auth/logout"];

      let logoutSucceeded = false;
      for (const endpoint of endpoints) {
        try {
          await api.post(endpoint);
          logoutSucceeded = true;
          break;
        } catch {
          // Try the next endpoint (some sessions may have been created under a different portal).
        }
      }
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
      clearCompanyContext();
      if (logoutSucceeded) {
        toast.success("Logged out successfully!");
        return { success: true };
      }
      toast.error("Error logging out");
      return { success: false };
    } catch {
      set({ error: "Error logging out", isLoading: false });
      toast.error("Error logging out");
      return { success: false };
    }
  },

  updateProfile: async (profileData) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.put("/auth/user/profile", profileData);
      set((state) => ({
        user: {
          ...state.user,
          ...response.data.user,
        },
        isLoading: false,
      }));
      toast.success("Profile updated successfully!");
      return { success: true, user: response.data.user };
    } catch (error) {
      set({
        error: error.response?.data?.message || "Error updating profile",
        isLoading: false,
      });
      toast.error(error.response?.data?.message || "Error updating profile");
      return { success: false };
    }
  },

  // Check Auth Status
  authCheck: async () => {
    set({ isCheckingAuth: true, error: null });
    try {
      const response = await api.get("/auth/user/authCheck");

      const user = response.data.user;
      const isServiceProviderPortal = user?.portal === "service_provider";

      if (isServiceProviderPortal) {
        try {
          const spResponse = await api.get("/sp/auth/auth-check");
          set({
            user: spResponse.data.user,
            isAuthenticated: true,
            isCheckingAuth: false,
          });
          persistCompanyContext(spResponse.data.user);
          return;
        } catch {
          // Fall back to legacy response if SP auth-check fails
        }
      }

      set({
        user,
        isAuthenticated: true,
        isCheckingAuth: false,
      });
      persistCompanyContext(user);
    } catch {
      try {
        const response = await api.get("/sp/auth/auth-check");
        set({
          user: response.data.user,
          isAuthenticated: true,
          isCheckingAuth: false,
        });
        persistCompanyContext(response.data.user);
      } catch {
        set({
          user: null,
          isAuthenticated: false,
          isCheckingAuth: false,
        });
        clearCompanyContext();
      }
    }
  },
}));

