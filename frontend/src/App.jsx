import { Routes, Route, Navigate } from "react-router-dom";
import { useEffect } from "react";
import { Toaster } from "react-hot-toast";
import { Loader } from "lucide-react";

import { useAuthStore } from "./store/authStore.js";

// Pages - Public
import HomePage from "./pages/HomePage.jsx";

// Pages - Auth
import UserLogin from "./pages/Auth/UserLogin.jsx";
import UserRegister from "./pages/Auth/UserRegister.jsx";
import CompanyLogin from "./pages/Auth/CompanyLogin.jsx";
import CompanyRegister from "./pages/Auth/CompanyRegister.jsx";
import CompanyDashboard from "./pages/Company/Dashboard.jsx";
import CreateEngineer from "./pages/Company/CreateEngineer.jsx";
import CompanyAdminSetPassword from "./pages/Company/SetPassword.jsx";

// Pages - User
import UserDashboard from "./pages/User/UserDashboard.jsx";
import CreateTicket from "./pages/User/CreateTicket.jsx";
import MyTickets from "./pages/User/MyTickets.jsx";
import EngineerResolution from "./pages/User/EngineerResolution.jsx";
import BillingPayment from "./pages/User/BillingPayment.jsx";
import BillingPaymentDetails from "./pages/User/BillingPaymentDetails.jsx";

// Pages - Engineer
import EngineerDashboard from "./pages/Engineer/EngineerDashboard.jsx";
import AssignedTickets from "./pages/Engineer/AssignedTickets.jsx";
import EngineerTicketDetails from "./pages/Engineer/EngineerTicketDetails.jsx";
import EngineerRatings from "./pages/Engineer/EngineerRatings.jsx";
import EngineerSetPassword from "./pages/Engineer/SetPassword.jsx";

// Pages - Admin
import AdminDashboard from "./pages/Admin/AdminDashboard.jsx";
import AdminAllTickets from "./pages/Admin/AllTickets.jsx";
import AdminUsers from "./pages/Admin/Users.jsx";
import AdminBillingSystem from "./pages/Admin/BillingSystem.jsx";
import AdminEngineerProofs from "./pages/Admin/EngineerProofs.jsx";
import AdminReports from "./pages/Admin/Reports.jsx";

// Shared Pages
import TicketDetails from "./pages/TicketDetails.jsx";
import Profile from "./pages/Profile.jsx";
import Notifications from "./pages/Notifications.jsx";
import MainAdminDashboard from "./pages/mainAdmin/MainAdminDashboard.jsx";
import MainAdminBillingManagement from "./pages/mainAdmin/BillingManagement.jsx";
import MainAdminPaymentVerification from "./pages/mainAdmin/PaymentVerification.jsx";
import MainAdminReports from "./pages/mainAdmin/Reports.jsx";
import MainAdminEngineerProofs from "./pages/mainAdmin/EngineerProofs.jsx";
import MainAdminEngineerResolutionsByCompany from "./pages/mainAdmin/EngineerResolutionsByCompany.jsx";
import MainAdminRegisterCompany from "./pages/mainAdmin/RegisterCompany.jsx";
import MainAdminAllTickets from "./pages/mainAdmin/AllTickets.jsx";
import MainAdminCompanies from "./pages/mainAdmin/Companies.jsx";
import MainAdminUsers from "./pages/mainAdmin/Users.jsx";

import "./App.css";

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

  // Role-based dashboard router
  const DashboardRouter = () => {
    if (!user) return <Navigate to="/" />;
    
    switch (user.role) {
      case "user":
      case "client_user":
        return <Navigate to="/user/dashboard" />;
      case "engineer":
      case "Engineer":
      case "sp_engineer":
        return <Navigate to="/engineer/dashboard" />;
      case "boss":
      case "Boss":
      case "mainAdmin":
      case "sp_admin":
      case "sp_manager":
      case "companyAdmin":
      case "admin":
      case "Admin":
        if (user.role === "mainAdmin") return <Navigate to="/main-admin/dashboard" />;
        if (user.role === "companyAdmin") return <Navigate to="/company/dashboard" />;
        return <Navigate to="/admin/dashboard" />;
      default:
        return <Navigate to="/" />;
    }
  };

  // Role guard component
  const RoleGuard = ({ children, allowedRoles }) => {
    if (!user) return <Navigate to="/" />;
    if (!allowedRoles.includes(user.role)) return <Navigate to="/dashboard" />;
    return children;
  };

  return (
    <>
      <Routes>
        {/* Public Routes */}
        <Route
          path="/"
          element={user ? <DashboardRouter /> : <HomePage />}
        />

        {/* Auth Routes - User */}
        <Route
          path="/login"
          element={!user ? <UserLogin /> : <DashboardRouter />}
        />
        <Route
          path="/register"
          element={!user ? <UserRegister /> : <DashboardRouter />}
        />
        <Route
          path="/user/login"
          element={!user ? <UserLogin /> : <DashboardRouter />}
        />
        <Route
          path="/user/register"
          element={!user ? <UserRegister /> : <DashboardRouter />}
        />
        <Route
          path="/engineer/set-password"
          element={<EngineerSetPassword />}
        />

        {/* Auth Routes - Company */}
        <Route
          path="/company/login"
          element={!user ? <CompanyLogin /> : <DashboardRouter />}
        />
        <Route
          path="/company/register"
          element={!user ? <CompanyRegister /> : <DashboardRouter />}
        />
        <Route
          path="/company/set-password"
          element={<CompanyAdminSetPassword />}
        />

        {/* Dashboard - Role-based redirect */}
        <Route path="/dashboard" element={<DashboardRouter />} />

        {/* User Routes */}
        <Route
          path="/user/dashboard"
          element={
            <RoleGuard allowedRoles={["user", "client_user"]}>
              <UserDashboard />
            </RoleGuard>
          }
        />
        <Route
          path="/user/tickets/create"
          element={
            <RoleGuard allowedRoles={["user", "client_user"]}>
              <CreateTicket />
            </RoleGuard>
          }
        />
        <Route
          path="/user/tickets"
          element={
            <RoleGuard allowedRoles={["user", "client_user"]}>
              <MyTickets />
            </RoleGuard>
          }
        />
        <Route
          path="/user/engineer-resolution"
          element={
            <RoleGuard allowedRoles={["user", "client_user"]}>
              <EngineerResolution />
            </RoleGuard>
          }
        />
        <Route
          path="/user/billing-payment"
          element={
            <RoleGuard allowedRoles={["user", "client_user"]}>
              <BillingPayment />
            </RoleGuard>
          }
        />
        <Route
          path="/user/billing-payment/:id"
          element={
            <RoleGuard allowedRoles={["user", "client_user"]}>
              <BillingPaymentDetails />
            </RoleGuard>
          }
        />

        {/* Company Routes - Engineer */}
        <Route
          path="/company/dashboard"
          element={
            <RoleGuard allowedRoles={["companyAdmin"]}>
              <CompanyDashboard />
            </RoleGuard>
          }
        />
        <Route
          path="/company/create-engineer"
          element={
            <RoleGuard allowedRoles={["companyAdmin"]}>
              <CreateEngineer />
            </RoleGuard>
          }
        />
        <Route
          path="/engineer/dashboard"
          element={
            <RoleGuard allowedRoles={["engineer", "Engineer", "sp_engineer"]}>
              <EngineerDashboard />
            </RoleGuard>
          }
        />
        <Route
          path="/engineer/tickets"
          element={
            <RoleGuard allowedRoles={["engineer", "Engineer", "sp_engineer"]}>
              <AssignedTickets />
            </RoleGuard>
          }
        />
        <Route
          path="/engineer/tickets/:id"
          element={
            <RoleGuard allowedRoles={["engineer", "Engineer", "sp_engineer"]}>
              <EngineerTicketDetails />
            </RoleGuard>
          }
        />
        <Route
          path="/engineer/ratings"
          element={
            <RoleGuard allowedRoles={["engineer", "Engineer", "sp_engineer"]}>
              <EngineerRatings />
            </RoleGuard>
          }
        />

        {/* Admin Routes */}
        <Route
          path="/admin/dashboard"
          element={
            <RoleGuard allowedRoles={["boss", "admin", "Admin", "sp_admin", "sp_manager", "companyAdmin"]}>
              <AdminDashboard />
            </RoleGuard>
          }
        />
        <Route
          path="/admin/tickets"
          element={
            <RoleGuard allowedRoles={["boss", "admin", "Admin", "sp_admin", "sp_manager", "companyAdmin"]}>
              <AdminAllTickets />
            </RoleGuard>
          }
        />
        <Route
          path="/admin/all-tickets"
          element={
            <RoleGuard allowedRoles={["boss", "admin", "Admin", "sp_admin", "sp_manager", "companyAdmin"]}>
              <AdminAllTickets />
            </RoleGuard>
          }
        />
        <Route
          path="/admin/users"
          element={
            <RoleGuard allowedRoles={["boss", "admin", "Admin", "sp_admin", "sp_manager", "companyAdmin"]}>
              <AdminUsers />
            </RoleGuard>
          }
        />
        <Route
          path="/admin/billing"
          element={
            <RoleGuard allowedRoles={["boss", "admin", "Admin", "sp_admin", "sp_manager", "companyAdmin"]}>
              <AdminBillingSystem />
            </RoleGuard>
          }
        />
        <Route
          path="/admin/proofs"
          element={
            <RoleGuard allowedRoles={["boss", "admin", "Admin", "sp_admin", "sp_manager", "companyAdmin"]}>
              <AdminEngineerProofs />
            </RoleGuard>
          }
        />
        <Route
          path="/admin/reports"
          element={
            <RoleGuard allowedRoles={["boss", "admin", "Admin", "sp_admin", "sp_manager", "companyAdmin"]}>
              <AdminReports />
            </RoleGuard>
          }
        />

        {/* Main Admin Routes */}
        <Route
          path="/main-admin/dashboard"
          element={
            <RoleGuard allowedRoles={["mainAdmin"]}>
              <MainAdminDashboard />
            </RoleGuard>
          }
        />
        <Route
          path="/main-admin/billing"
          element={
            <RoleGuard allowedRoles={["mainAdmin"]}>
              <MainAdminBillingManagement />
            </RoleGuard>
          }
        />
        <Route
          path="/main-admin/payments"
          element={
            <RoleGuard allowedRoles={["mainAdmin"]}>
              <MainAdminPaymentVerification />
            </RoleGuard>
          }
        />
        <Route
          path="/main-admin/proofs"
          element={
            <RoleGuard allowedRoles={["mainAdmin"]}>
              <MainAdminEngineerProofs />
            </RoleGuard>
          }
        />
        <Route
          path="/main-admin/engineer-resolution/:companyId"
          element={
            <RoleGuard allowedRoles={["mainAdmin"]}>
              <MainAdminEngineerResolutionsByCompany />
            </RoleGuard>
          }
        />
        <Route
          path="/main-admin/reports"
          element={
            <RoleGuard allowedRoles={["mainAdmin"]}>
              <MainAdminReports />
            </RoleGuard>
          }
        />
        <Route
          path="/main-admin/tickets"
          element={
            <RoleGuard allowedRoles={["mainAdmin"]}>
              <MainAdminAllTickets />
            </RoleGuard>
          }
        />
        <Route
          path="/main-admin/users"
          element={
            <RoleGuard allowedRoles={["mainAdmin"]}>
              <MainAdminUsers />
            </RoleGuard>
          }
        />
        <Route
          path="/main-admin/companies"
          element={
            <RoleGuard allowedRoles={["mainAdmin"]}>
              <MainAdminCompanies />
            </RoleGuard>
          }
        />
        <Route
          path="/main-admin/companies/register"
          element={
            <RoleGuard allowedRoles={["mainAdmin"]}>
              <MainAdminRegisterCompany />
            </RoleGuard>
          }
        />

        {/* Shared Routes */}
        <Route
          path="/tickets/:id"
          element={user ? <TicketDetails /> : <Navigate to="/" />}
        />
        <Route
          path="/profile"
          element={user ? <Profile /> : <Navigate to="/" />}
        />
        <Route
          path="/notifications"
          element={user ? <Notifications /> : <Navigate to="/" />}
        />

        {/* Catch All */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>

      <Toaster position="top-right" />
    </>
  );
}

export default App;
