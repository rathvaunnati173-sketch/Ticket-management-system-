# Frontend Architecture - Ticket Management System

## Overview

The frontend is built with **React.js** using **Vite** as the build tool and **Zustand** for state management. The UI is styled with **Tailwind CSS**.

## Project Structure

```
frontend/
├── public/                 # Static assets
├── src/
│   ├── assets/            # Images, fonts, icons
│   ├── components/        # Reusable UI components
│   │   ├── ui/           # Basic UI components (Button, Card)
│   │   ├── ConfirmDialog.jsx
│   │   ├── DashboardLayout.jsx
│   │   ├── Header.jsx
│   │   ├── ProtectedRouter.jsx
│   │   ├── Sidebar.jsx
│   │   └── TicketDashboard.jsx
│   ├── pages/            # Page components
│   │   ├── Admin/        # Admin/Boss pages
│   │   ├── Auth/         # Login/Signup pages
│   │   ├── User/         # User pages
│   │   ├── HomePage.jsx
│   │   ├── Profile.jsx
│   │   ├── SubmitTicket.jsx
│   │   └── TicketDetails.jsx
│   ├── store/            # Zustand stores
│   │   ├── authStore.js  # Authentication state
│   │   └── ticketStore.js # Ticket operations
│   ├── App.jsx           # Main app component
│   ├── main.jsx          # Entry point
│   └── index.css         # Global styles
├── package.json
├── tailwind.config.mjs
└── vite.config.js
```

## State Management Architecture

### Zustand Store Pattern

```
┌─────────────────────────────────────────────────────────────┐
│                      ZUSTAND STORES                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────────┐    ┌─────────────────────┐        │
│  │     authStore       │    │    ticketStore      │        │
│  ├─────────────────────┤    ├─────────────────────┤        │
│  │ user: null          │    │ tickets: []         │        │
│  │ isSigningUp: false  │    │ assignedTickets: [] │        │
│  │ isLoggingIn: false  │    │ isLoading: false    │        │
│  │ isCheckingAuth: true│    │ isCreating: false   │        │
│  ├─────────────────────┤    ├─────────────────────┤        │
│  │ Actions:            │    │ Actions:            │        │
│  │ • userSignup()      │    │ • createTicket()    │        │
│  │ • userLogin()       │    │ • fetchUserTickets()│        │
│  │ • adminLogin()      │    │ • deleteTicket()    │        │
│  │ • userLogout()      │    │ • clearTickets()    │        │
│  │ • authCheck()       │    │                     │        │
│  └─────────────────────┘    └─────────────────────┘        │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Auth Store (authStore.js)

**State:**
```javascript
{
  user: null,              // Current user object
  isSigningUp: false,      // Signup loading state
  isLoggingIn: false,      // Login loading state
  isLoggingOut: false,     // Logout loading state
  isCheckingAuth: true     // Initial auth check state
}
```

**Actions:**
- `userSignup(credentials)` - Register new user
- `userLogin(credentials)` - Login user
- `adminLogin(credentials)` - Login as admin/engineer/boss
- `userLogout()` - Logout user
- `authCheck()` - Verify authentication status

### Ticket Store (ticketStore.js)

**State:**
```javascript
{
  tickets: [],             // User's tickets
  assignedTickets: [],     // Engineer's assigned tickets
  isLoading: false,        // General loading state
  isCreating: false,       // Create ticket loading
  isUpdating: false,       // Update ticket loading
  isDeleting: false,       // Delete ticket loading
  isFetching: false        // Fetch tickets loading
}
```

**Actions:**
- `createTicket(ticketData)` - Create new ticket
- `fetchUserTickets()` - Get user's tickets
- `deleteTicket(id)` - Delete a ticket
- `clearTickets()` - Clear tickets from state

## Recommended Store Extensions

### 1. Engineer Store (engineerStore.js)

```javascript
import { create } from "zustand";
import axios from "axios";
import toast from "react-hot-toast";

const axiosInstance = axios.create({
  baseURL: "http://localhost:3000/api/v1/engineer",
  withCredentials: true,
});

export const useEngineerStore = create((set, get) => ({
  // State
  assignedTickets: [],
  currentTicket: null,
  statistics: null,
  isLoading: false,
  isUpdatingStatus: false,
  isUploadingProof: false,

  // Actions
  fetchAssignedTickets: async (filters = {}) => {
    set({ isLoading: true });
    try {
      const params = new URLSearchParams(filters);
      const res = await axiosInstance.get(`/tickets/assigned-tickets?${params}`);
      set({ assignedTickets: res.data.tickets, isLoading: false });
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to fetch tickets");
      set({ isLoading: false });
    }
  },

  getTicketDetails: async (ticketId) => {
    set({ isLoading: true });
    try {
      const res = await axiosInstance.get(`/tickets/${ticketId}/details`);
      set({ currentTicket: res.data.ticket, isLoading: false });
      return res.data.ticket;
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to fetch ticket");
      set({ isLoading: false });
    }
  },

  startWork: async (ticketId) => {
    set({ isUpdatingStatus: true });
    try {
      const res = await axiosInstance.post(`/tickets/${ticketId}/start`);
      toast.success("Work started on ticket");
      get().updateTicketInList(res.data.ticket);
      set({ isUpdatingStatus: false });
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to start work");
      set({ isUpdatingStatus: false });
    }
  },

  updateStatus: async (ticketId, newStatus, reason = "") => {
    set({ isUpdatingStatus: true });
    try {
      const res = await axiosInstance.put(`/tickets/${ticketId}/status`, {
        newStatus,
        reason,
      });
      toast.success(`Status updated to ${newStatus}`);
      get().updateTicketInList(res.data.ticket);
      set({ isUpdatingStatus: false });
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update status");
      set({ isUpdatingStatus: false });
    }
  },

  uploadProof: async (ticketId, file, description) => {
    set({ isUploadingProof: true });
    try {
      const formData = new FormData();
      formData.append("proof", file);
      formData.append("description", description);

      const res = await axiosInstance.post(
        `/tickets/${ticketId}/proof`,
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );
      toast.success("Proof uploaded successfully");
      set({ isUploadingProof: false });
      return res.data.proof;
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to upload proof");
      set({ isUploadingProof: false });
    }
  },

  addInternalComment: async (ticketId, text) => {
    try {
      const res = await axiosInstance.post(
        `/tickets/${ticketId}/internal-comment`,
        { text }
      );
      toast.success("Comment added");
      return res.data.comment;
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to add comment");
    }
  },

  getStatistics: async () => {
    try {
      const res = await axiosInstance.get("/tickets/statistics");
      set({ statistics: res.data.statistics });
      return res.data.statistics;
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to fetch statistics");
    }
  },

  // Helper to update ticket in list
  updateTicketInList: (updatedTicket) => {
    set((state) => ({
      assignedTickets: state.assignedTickets.map((t) =>
        t._id === updatedTicket._id ? updatedTicket : t
      ),
      currentTicket:
        state.currentTicket?._id === updatedTicket._id
          ? updatedTicket
          : state.currentTicket,
    }));
  },

  clearCurrentTicket: () => set({ currentTicket: null }),
}));
```

### 2. Boss Store (bossStore.js)

```javascript
import { create } from "zustand";
import axios from "axios";
import toast from "react-hot-toast";

const axiosInstance = axios.create({
  baseURL: "http://localhost:3000/api/v1/boss",
  withCredentials: true,
});

export const useBossStore = create((set, get) => ({
  // State
  allTickets: [],
  engineers: [],
  dashboardStats: null,
  currentTicket: null,
  engineerPerformance: null,
  isLoading: false,
  pagination: {
    total: 0,
    pages: 0,
    currentPage: 1,
    perPage: 20,
  },

  // Actions
  fetchAllTickets: async (filters = {}, page = 1) => {
    set({ isLoading: true });
    try {
      const params = new URLSearchParams({ ...filters, page });
      const res = await axiosInstance.get(`/tickets?${params}`);
      set({
        allTickets: res.data.tickets,
        pagination: res.data.pagination,
        isLoading: false,
      });
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to fetch tickets");
      set({ isLoading: false });
    }
  },

  getTicketDetails: async (ticketId) => {
    set({ isLoading: true });
    try {
      const res = await axiosInstance.get(`/tickets/${ticketId}`);
      set({ currentTicket: res.data.ticket, isLoading: false });
      return res.data.ticket;
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to fetch ticket");
      set({ isLoading: false });
    }
  },

  assignTicket: async (ticketId, engineerId, reason) => {
    try {
      const res = await axiosInstance.post(`/tickets/${ticketId}/assign`, {
        engineerId,
        reason,
      });
      toast.success("Ticket assigned successfully");
      get().updateTicketInList(res.data.ticket);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to assign ticket");
    }
  },

  closeTicket: async (ticketId, closureReason) => {
    try {
      const res = await axiosInstance.post(`/tickets/${ticketId}/close`, {
        closureReason,
      });
      toast.success("Ticket closed permanently");
      get().updateTicketInList(res.data.ticket);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to close ticket");
    }
  },

  fetchEngineers: async (filters = {}) => {
    try {
      const params = new URLSearchParams(filters);
      const res = await axiosInstance.get(`/engineers?${params}`);
      set({ engineers: res.data.engineers });
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to fetch engineers");
    }
  },

  getEngineerPerformance: async (engineerId) => {
    try {
      const res = await axiosInstance.get(
        `/engineers/${engineerId}/performance`
      );
      set({ engineerPerformance: res.data });
      return res.data;
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to fetch performance"
      );
    }
  },

  toggleEngineerAvailability: async (engineerId) => {
    try {
      const res = await axiosInstance.put(
        `/engineers/${engineerId}/availability`
      );
      toast.success(res.data.message);
      get().fetchEngineers(); // Refresh list
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to toggle availability");
    }
  },

  getDashboardStatistics: async () => {
    try {
      const res = await axiosInstance.get("/dashboard/statistics");
      set({ dashboardStats: res.data.statistics });
      return res.data.statistics;
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to fetch statistics");
    }
  },

  verifyProof: async (proofId, verificationNotes) => {
    try {
      const res = await axiosInstance.put(`/proofs/${proofId}/verify`, {
        verificationNotes,
      });
      toast.success("Proof verified successfully");
      return res.data.proof;
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to verify proof");
    }
  },

  // Helper
  updateTicketInList: (updatedTicket) => {
    set((state) => ({
      allTickets: state.allTickets.map((t) =>
        t._id === updatedTicket._id ? updatedTicket : t
      ),
      currentTicket:
        state.currentTicket?._id === updatedTicket._id
          ? updatedTicket
          : state.currentTicket,
    }));
  },
}));
```

### 3. Notification Store (notificationStore.js)

```javascript
import { create } from "zustand";
import axios from "axios";
import toast from "react-hot-toast";

const axiosInstance = axios.create({
  baseURL: "http://localhost:3000/api/v1/notifications",
  withCredentials: true,
});

export const useNotificationStore = create((set, get) => ({
  // State
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  pagination: {
    total: 0,
    pages: 0,
    currentPage: 1,
    perPage: 20,
  },

  // Actions
  fetchNotifications: async (options = {}) => {
    set({ isLoading: true });
    try {
      const { unreadOnly = false, page = 1 } = options;
      const params = new URLSearchParams({ unreadOnly, page });
      const res = await axiosInstance.get(`/?${params}`);
      set({
        notifications: res.data.notifications,
        unreadCount: res.data.unreadCount,
        pagination: res.data.pagination,
        isLoading: false,
      });
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to fetch notifications");
      set({ isLoading: false });
    }
  },

  getUnreadCount: async () => {
    try {
      const res = await axiosInstance.get("/unread/count");
      set({ unreadCount: res.data.unreadCount });
    } catch (error) {
      console.error("Failed to fetch unread count", error);
    }
  },

  markAsRead: async (notificationId) => {
    try {
      await axiosInstance.put(`/${notificationId}/read`);
      set((state) => ({
        notifications: state.notifications.map((n) =>
          n._id === notificationId ? { ...n, isRead: true } : n
        ),
        unreadCount: Math.max(0, state.unreadCount - 1),
      }));
    } catch (error) {
      toast.error("Failed to mark as read");
    }
  },

  markAllAsRead: async () => {
    try {
      await axiosInstance.put("/read/all");
      set((state) => ({
        notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
        unreadCount: 0,
      }));
      toast.success("All notifications marked as read");
    } catch (error) {
      toast.error("Failed to mark all as read");
    }
  },

  deleteNotification: async (notificationId) => {
    try {
      await axiosInstance.delete(`/${notificationId}`);
      set((state) => ({
        notifications: state.notifications.filter(
          (n) => n._id !== notificationId
        ),
      }));
    } catch (error) {
      toast.error("Failed to delete notification");
    }
  },

  // Polling for real-time updates
  startPolling: (interval = 30000) => {
    const poll = () => get().getUnreadCount();
    poll(); // Initial check
    return setInterval(poll, interval);
  },

  stopPolling: (intervalId) => {
    clearInterval(intervalId);
  },
}));
```

## Routing Structure

```
┌─────────────────────────────────────────────────────────────┐
│                      ROUTE STRUCTURE                        │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Public Routes:                                             │
│  ├── /                      → HomePage                      │
│  ├── /login                 → LoginPage                     │
│  └── /signup                → SignupPage                    │
│                                                             │
│  Protected Routes (Require Auth):                           │
│  ├── /dashboard             → Role-based redirect           │
│  │   ├── user               → UserDashboard                 │
│  │   ├── engineer           → EngineerDashboard             │
│  │   └── boss               → BossDashboard                 │
│  ├── /dashboard/tickets     → MyTickets                     │
│  ├── /dashboard/tickets/create → CreateTicket               │
│  └── /tickets/:id           → TicketDetails                 │
│                                                             │
│  Engineer Routes:                                           │
│  ├── /engineer/dashboard    → EngineerDashboard             │
│  ├── /engineer/tickets      → AssignedTickets               │
│  └── /engineer/tickets/:id  → EngineerTicketDetails         │
│                                                             │
│  Boss Routes:                                               │
│  ├── /boss/dashboard        → BossDashboard                 │
│  ├── /boss/tickets          → AllTickets                    │
│  ├── /boss/tickets/:id      → AdminTicketDetails            │
│  ├── /boss/engineers        → EngineerManagement            │
│  └── /boss/analytics        → AnalyticsDashboard            │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## Updated App.jsx Structure

```jsx
import { Routes, Route, Navigate } from "react-router-dom";
import { useEffect } from "react";
import { Toaster } from "react-hot-toast";
import { Loader } from "lucide-react";

import { useAuthStore } from "./store/authStore";

// Pages
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/Auth/LoginPage";
import SignupPage from "./pages/Auth/SignupPage";

// User Pages
import UserDashboard from "./pages/User/UserDashboard";
import CreateTicket from "./pages/User/CreateTicket";
import MyTickets from "./pages/User/MyTickets";

// Engineer Pages
import EngineerDashboard from "./pages/Engineer/EngineerDashboard";
import AssignedTickets from "./pages/Engineer/AssignedTickets";
import EngineerTicketDetails from "./pages/Engineer/EngineerTicketDetails";

// Boss Pages
import BossDashboard from "./pages/Boss/BossDashboard";
import AllTickets from "./pages/Boss/AllTickets";
import EngineerManagement from "./pages/Boss/EngineerManagement";
import AnalyticsDashboard from "./pages/Boss/AnalyticsDashboard";

// Shared
import TicketDetails from "./pages/TicketDetails";
import Profile from "./pages/Profile";

function App() {
  const { user, isCheckingAuth, authCheck } = useAuthStore();

  useEffect(() => {
    authCheck();
  }, [authCheck]);

  if (isCheckingAuth) {
    return (
      <div className="h-screen flex justify-center items-center">
        <Loader className="animate-spin size-10 text-blue-500" />
      </div>
    );
  }

  // Role-based dashboard component
  const DashboardRouter = () => {
    if (!user) return <Navigate to="/login" />;
    
    switch (user.role) {
      case "user":
        return <UserDashboard />;
      case "engineer":
        return <EngineerDashboard />;
      case "boss":
        return <BossDashboard />;
      default:
        return <Navigate to="/login" />;
    }
  };

  return (
    <>
      <Routes>
        {/* Public Routes */}
        <Route
          path="/"
          element={user ? <Navigate to="/dashboard" /> : <HomePage />}
        />
        <Route
          path="/login"
          element={!user ? <LoginPage /> : <Navigate to="/dashboard" />}
        />
        <Route
          path="/signup"
          element={!user ? <SignupPage /> : <Navigate to="/dashboard" />}
        />

        {/* Protected Routes */}
        <Route path="/dashboard" element={<DashboardRouter />} />
        
        {/* User Routes */}
        <Route
          path="/dashboard/tickets/create"
          element={user?.role === "user" ? <CreateTicket /> : <Navigate to="/dashboard" />}
        />
        <Route
          path="/dashboard/tickets"
          element={user?.role === "user" ? <MyTickets /> : <Navigate to="/dashboard" />}
        />

        {/* Engineer Routes */}
        <Route
          path="/engineer/tickets"
          element={user?.role === "engineer" ? <AssignedTickets /> : <Navigate to="/dashboard" />}
        />
        <Route
          path="/engineer/tickets/:id"
          element={user?.role === "engineer" ? <EngineerTicketDetails /> : <Navigate to="/dashboard" />}
        />

        {/* Boss Routes */}
        <Route
          path="/boss/tickets"
          element={user?.role === "boss" ? <AllTickets /> : <Navigate to="/dashboard" />}
        />
        <Route
          path="/boss/tickets/:id"
          element={user?.role === "boss" ? <TicketDetails /> : <Navigate to="/dashboard" />}
        />
        <Route
          path="/boss/engineers"
          element={user?.role === "boss" ? <EngineerManagement /> : <Navigate to="/dashboard" />}
        />
        <Route
          path="/boss/analytics"
          element={user?.role === "boss" ? <AnalyticsDashboard /> : <Navigate to="/dashboard" />}
        />

        {/* Shared Routes */}
        <Route
          path="/tickets/:id"
          element={user ? <TicketDetails /> : <Navigate to="/login" />}
        />
        <Route
          path="/profile"
          element={user ? <Profile /> : <Navigate to="/login" />}
        />

        {/* Catch All */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>

      <Toaster position="top-right" />
    </>
  );
}

export default App;
```

## Component Hierarchy

```
App
├── Routes
│   ├── HomePage
│   ├── LoginPage
│   ├── SignupPage
│   ├── DashboardRouter
│   │   ├── UserDashboard
│   │   │   ├── DashboardLayout
│   │   │   │   ├── Sidebar
│   │   │   │   ├── Header
│   │   │   │   └── Outlet
│   │   │   │       ├── StatsCards
│   │   │   │       ├── RecentTickets
│   │   │   │       └── QuickActions
│   │   ├── EngineerDashboard
│   │   │   ├── DashboardLayout
│   │   │   │   └── Outlet
│   │   │   │       ├── AssignedTicketsList
│   │   │   │       ├── PerformanceStats
│   │   │   │       └── TicketActions
│   │   └── BossDashboard
│   │       ├── DashboardLayout
│   │       │   └── Outlet
│   │       │       ├── OverviewStats
│   │       │       ├── PriorityDistribution
│   │       │       └── EngineerRanking
│   ├── CreateTicket
│   ├── MyTickets
│   ├── AssignedTickets
│   ├── AllTickets
│   ├── EngineerManagement
│   ├── AnalyticsDashboard
│   ├── TicketDetails
│   └── Profile
└── Toaster
```

## Key Design Patterns

1. **Store Separation**: Each domain (auth, tickets, engineer, boss, notifications) has its own store
2. **Loading States**: Each async action has its own loading state for granular UI control
3. **Optimistic Updates**: Update UI immediately, rollback on error
4. **Polling**: Notifications use polling for real-time updates
5. **Role-Based Routing**: Dashboard and routes adapt based on user role
