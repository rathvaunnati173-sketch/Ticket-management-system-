import React, { useEffect, useRef, useState } from "react";
import { Menu, Bell, LogOut, PencilLine, ShieldCheck } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";

const Header = ({ toggleSidebar, pageTitle }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const profileRef = useRef(null);
  const { user, logout, isLoading } = useAuthStore();
  const [showProfile, setShowProfile] = useState(false);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfile(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setShowProfile(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  useEffect(() => {
    setShowProfile(false);
  }, [location.pathname]);

  const handleEditProfile = () => {
    setShowProfile(false);
    navigate("/profile", { state: { edit: true } });
  };

  const handleLogout = async () => {
    setShowProfile(false);
    const result = await logout();
    if (result?.success) {
      navigate("/");
    }
  };

  const roleLabel = user?.role === "client_user" ? "Client User" : user?.role || "User";

  return (
    <header className="sticky top-0 z-10 relative border-b border-[#d8e2eb] bg-white/85 backdrop-blur">
      <div className="px-4 py-4 sm:px-6 lg:px-8 flex items-center justify-between">
        <div className="flex items-center">
          <button
            type="button"
            className="md:hidden p-2 rounded-md text-[#4f6478] hover:text-[#10243a] hover:bg-[#f1f6fb]"
            onClick={toggleSidebar}
          >
            <Menu className="h-6 w-6" />
          </button>
          {pageTitle ? (
            <h1 className="ml-2 md:ml-0 text-[1.65rem] font-extrabold tracking-tight text-[#10243a]">
              {pageTitle}
            </h1>
          ) : null}
        </div>

        <div className="flex items-center space-x-4">
          <div className="relative">
            <button
              type="button"
              onClick={() => navigate("/notifications")}
              className="rounded-full border border-[#d8e2eb] bg-white p-2 text-[#4f6478] hover:text-[#10243a] hover:bg-[#f1f6fb]"
            >
              <Bell className="h-6 w-6" />
            </button>
          </div>

          <div ref={profileRef} className="relative">
            <button
              type="button"
              className="flex items-center gap-3 rounded-full border border-transparent bg-transparent px-0 py-0 text-left shadow-none outline-none"
              onClick={() => {
                if (location.pathname === "/profile") {
                  navigate("/profile", { replace: true, state: { closeEdit: true } });
                }
                setShowProfile((current) => !current);
              }}
            >
              <span className="hidden md:block text-sm font-semibold text-[#294760]">{user?.name}</span>
              <div className="h-10 w-10 rounded-full bg-[#5f7f95] flex items-center justify-center text-white shadow-sm">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
            </button>

            {showProfile && (
              <div className="absolute right-0 mt-3 w-80 rounded-2xl border border-[#d8e2eb] bg-white p-5 shadow-xl z-50">
                <div className="flex items-center gap-3 border-b border-[#e7eef4] pb-4">
                  <div className="h-14 w-14 rounded-full bg-[#5f7f95] flex items-center justify-center text-xl font-bold text-white shadow-sm">
                    {user?.name?.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-xl font-bold text-[#10243a]">{user?.name}</h3>
                    <p className="truncate text-sm text-[#4f6478]">{user?.email}</p>
                    <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#eef4f8] px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-[#406078]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {roleLabel}
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid gap-3">
                  <button
                    type="button"
                    onClick={handleEditProfile}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#d8e2eb] bg-white px-4 py-3 text-sm font-semibold text-[#294760] transition-colors hover:bg-[#f3f7fa]"
                  >
                    <PencilLine className="h-4 w-4" />
                    Edit Profile
                  </button>

                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={handleLogout}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#10243a] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0d1d30] disabled:opacity-60"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
