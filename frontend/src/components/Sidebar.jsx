import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import placeholderLogo from "../assets/sdm-logo.svg";
import {
  LayoutDashboard,
  TicketCheck,
  Users,
  Tickets,
  Ticket,
  LogOut,
  PlusCircle,
  TicketIcon,
  Star,
  Receipt,
  ChartColumnBig,
  UserPlus,
  FileCheck2,
  ExternalLink,
} from "lucide-react";

const Sidebar = ({ isOpen, isMobile, toggleSidebar }) => {
  const { user, logout, isLoading } = useAuthStore();
  const currentUser = user;
  const navigate = useNavigate();
  const PROJECT_TITLE = "ServiceDesk Management System";

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const isBossRole = ["boss", "admin", "Admin", "sp_admin", "sp_manager", "companyAdmin"].includes(
    currentUser?.role
  );
  const isEngineerRole = ["engineer", "Engineer", "sp_engineer"].includes(
    currentUser?.role
  );
  const isMainAdminRole = ["mainAdmin"].includes(currentUser?.role);
  const isUserRole = ["user", "client_user"].includes(currentUser?.role);
  const isServiceProviderPortal = currentUser?.portal === "service_provider";

  const getStoredValue = (key) => {
    try {
      return String(localStorage.getItem(key) || "").trim();
    } catch {
      return "";
    }
  };

  const storedCompanyName = getStoredValue("sdms_companyName");
  const storedCompanyLogo = getStoredValue("sdms_companyLogo");

  const normalizedCompanyName = String(
    currentUser?.company?.name || currentUser?.companyName || ""
  ).trim();
  const companyLogoUrl = String(
    currentUser?.company?.logo || currentUser?.companyLogo || ""
  ).trim();

  const effectiveCompanyName = normalizedCompanyName || storedCompanyName;
  const effectiveCompanyLogoUrl = companyLogoUrl || storedCompanyLogo;

  const shouldShowCompanyNameInTitle =
    currentUser?.role !== "mainAdmin" && isServiceProviderPortal && effectiveCompanyName;

  const sidebarTitle = shouldShowCompanyNameInTitle ? effectiveCompanyName : PROJECT_TITLE;

  const logoSrc = isServiceProviderPortal
    ? effectiveCompanyLogoUrl || placeholderLogo
    : placeholderLogo;

  const getRoleLabel = (role) => {
    switch (role) {
      case "sp_engineer":
      case "engineer":
      case "Engineer":
        return "Engineer";
      case "sp_admin":
      case "sp_manager":
      case "admin":
      case "Admin":
      case "boss":
      case "companyAdmin":
        return "";
      case "mainAdmin":
        return "";
      case "client_user":
      case "user":
        return "User";
      default:
        return role || "";
    }
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center px-4 py-3.5 text-sm font-semibold rounded-xl transition-all no-underline hover:no-underline ${
      isActive
        ? "bg-white/18 text-white shadow-sm backdrop-blur"
        : "text-[#dbe8f2] hover:bg-white/10"
    }`;

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-20 w-64 text-white transform transition-transform duration-300 ease-in-out
        ${isOpen ? "translate-x-0" : "-translate-x-full"}
        ${!isMobile && "md:translate-x-0"}
        border-r border-white/10 bg-gradient-to-b from-[#6B8FA3] via-[#5f7f95] to-[#4f6d83]
      `}
    >
      <div className="flex flex-col h-full">
        <div className="p-5 border-b border-white/15">
          <div className="flex flex-col items-center justify-center gap-3">
            <div className="rounded-2xl bg-white p-2.5 shadow-sm ring-1 ring-white/10">
              <img
                src={logoSrc}
                alt="Company Logo"
                className="h-12 w-12 select-none object-contain"
                draggable="false"
              />
            </div>
            <span className="max-w-[14rem] text-[1.6rem] leading-tight font-extrabold tracking-tight text-center">
              {sidebarTitle}
            </span>
          </div>
        </div>

        <div className="px-3 py-4 flex-1 overflow-y-auto">
          <nav className="space-y-1">
            {isBossRole && (
              <>
                <NavLink
                  end
                  to="/admin/dashboard"
                  className={navLinkClass}
                  onClick={() => isMobile && toggleSidebar()}
                >
                  <LayoutDashboard className="mr-3 h-5 w-5" />
                  Dashboard
                </NavLink>
                <NavLink
                  end
                  to="/admin/tickets"
                  className={navLinkClass}
                  onClick={() => isMobile && toggleSidebar()}
                >
                  <Tickets className="mr-3 h-5 w-5" />
                  All Tickets
                </NavLink>
                <NavLink
                  end
                  to="/admin/users"
                  className={navLinkClass}
                  onClick={() => isMobile && toggleSidebar()}
                >
                  <Users className="mr-3 h-5 w-5" />
                  Engineers
                </NavLink>
                {currentUser?.role === "companyAdmin" && (
                  <NavLink
                    end
                    to="/company/create-engineer"
                    className={navLinkClass}
                    onClick={() => isMobile && toggleSidebar()}
                  >
                    <UserPlus className="mr-3 h-5 w-5" />
                    Create Engineer
                  </NavLink>
                )}
              </>
            )}

            {isMainAdminRole && (
              <>
                <NavLink
                  end
                  to="/main-admin/dashboard"
                  className={navLinkClass}
                  onClick={() => isMobile && toggleSidebar()}
                >
                  <LayoutDashboard className="mr-3 h-5 w-5" />
                  Dashboard
                </NavLink>
                <NavLink
                  end
                  to="/main-admin/users"
                  className={navLinkClass}
                  onClick={() => isMobile && toggleSidebar()}
                >
                  <Users className="mr-3 h-5 w-5" />
                  All Users
                </NavLink>
                <NavLink
                  end
                  to="/main-admin/tickets"
                  className={navLinkClass}
                  onClick={() => isMobile && toggleSidebar()}
                >
                  <Tickets className="mr-3 h-5 w-5" />
                  All Tickets
                </NavLink>
                <NavLink
                  end
                  to="/main-admin/billing"
                  className={navLinkClass}
                  onClick={() => isMobile && toggleSidebar()}
                >
                  <Receipt className="mr-3 h-5 w-5" />
                  Billing
                </NavLink>
                <NavLink
                  end
                  to="/main-admin/payments"
                  className={navLinkClass}
                  onClick={() => isMobile && toggleSidebar()}
                >
                  <TicketCheck className="mr-3 h-5 w-5" />
                  Payments
                </NavLink>
                <NavLink
                  end
                  to="/main-admin/reports"
                  className={navLinkClass}
                  onClick={() => isMobile && toggleSidebar()}
                >
                  <ChartColumnBig className="mr-3 h-5 w-5" />
                  Reports
                </NavLink>
                <NavLink
                  end
                  to="/main-admin/companies"
                  className={navLinkClass}
                  onClick={() => isMobile && toggleSidebar()}
                >
                  <UserPlus className="mr-3 h-5 w-5" />
                  Companies
                </NavLink>
                <a
                  href="/user/login"
                  className="flex items-center px-4 py-3 text-sm font-medium rounded-md transition-colors no-underline hover:no-underline text-gray-200 hover:bg-[#5F7F95]/50"
                  onClick={() => isMobile && toggleSidebar()}
                >
                  <ExternalLink className="mr-3 h-5 w-5" />
                  User Panel
                </a>
              </>
            )}

            {isEngineerRole && (
              <>
                <NavLink
                  end
                  to="/engineer/dashboard"
                  className={navLinkClass}
                  onClick={() => isMobile && toggleSidebar()}
                >
                  <LayoutDashboard className="mr-3 h-5 w-5" />
                  Dashboard
                </NavLink>
                <NavLink
                  to="/engineer/tickets"
                  className={navLinkClass}
                  onClick={() => isMobile && toggleSidebar()}
                >
                  <TicketIcon className="mr-3 h-5 w-5" />
                  Assigned Tickets
                </NavLink>
                <NavLink
                  to="/engineer/ratings"
                  className={navLinkClass}
                  onClick={() => isMobile && toggleSidebar()}
                >
                  <Star className="mr-3 h-5 w-5" />
                  Rate Engineer
                </NavLink>
              </>
            )}

            {isUserRole && (
              <>
                <NavLink 
                  end
                  to="/user/dashboard"
                  className={navLinkClass}
                  onClick={() => isMobile && toggleSidebar()}
                >
                  <LayoutDashboard className="mr-3 h-5 w-5" />
                  Dashboard
                </NavLink>
                <NavLink
                  to="/user/tickets/create"
                  end
                  className={navLinkClass}
                  onClick={() => isMobile && toggleSidebar()}
                >
                  <PlusCircle className="mr-3 h-5 w-5" />
                  Create Ticket
                </NavLink>
                <NavLink 
                  to="/user/tickets"
                  end
                  className={navLinkClass}
                  onClick={() => isMobile && toggleSidebar() } 
                >
                  <Ticket className="mr-3 h-5 w-5 " />
                  My Tickets
                </NavLink>
                <NavLink
                  to="/user/engineer-resolution"
                  end
                  className={navLinkClass}
                  onClick={() => isMobile && toggleSidebar()}
                >
                  <FileCheck2 className="mr-3 h-5 w-5" />
                  User Acknowledgment
                </NavLink>
                <NavLink
                  to="/user/billing-payment"
                  end
                  className={navLinkClass}
                  onClick={() => isMobile && toggleSidebar()}
                >
                  <Receipt className="mr-3 h-5 w-5" />
                  Bill & Invoices
                </NavLink>
              </>
            )}
          </nav>
        </div>

        <div className="p-4 border-t border-white/15 bg-black/5">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="h-9 w-9 rounded-full bg-white/20 flex items-center justify-center">
                {currentUser?.name?.charAt(0).toUpperCase()}
              </div>
            </div>
            <div className="ml-3">
              {(() => {
                const roleLabel = getRoleLabel(currentUser?.role);
                return (
                  <>
              <p className="text-sm font-semibold text-white">
                {currentUser?.name}
              </p>
                    {roleLabel ? (
                      <p className="text-xs font-semibold text-[#dbe8f2] uppercase tracking-wide">
                        {roleLabel}
                      </p>
                    ) : null}
                  </>
                );
              })()}
            </div>
          </div>

          <button
            disabled={isLoading}
            onClick={handleLogout}
            className="mt-3 w-full font-semibold flex items-center justify-center px-4 py-2.5 text-sm text-[#294760] bg-white rounded-xl hover:bg-[#eef3f7] transition-colors"
          >
            <LogOut className="mr-2 h-4 w-4" />
            LogOut
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
