import { useState } from "react";
import Header from "./Header";
import Sidebar from "./Sidebar";
import UserRatingModal from "./UserRatingModal";
import { useAuthStore } from "../store/authStore";

const normalizeKey = (value) => String(value || "").trim().toLowerCase();

const hashString = (value) => {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
};

const getDashboardBackground = (user) => {
  const role = normalizeKey(user?.role);
  const companyName = normalizeKey(user?.company?.name);

  if (role === "user" || role === "client_user") {
    return {
      url: "/images/slide-2.webp",
      position: "center",
      mobilePosition: "center",
      brightness: 0.98,
      overlayStrong: 0.1,
      overlayMid: 0.20,
      overlayWeak: 0.1,
    };
  }

  if (role === "mainadmin") {
    return {
      url: "/images/slide-2.webp",
      position: "center",
      mobilePosition: "center",
      brightness: 0.98,
      overlayStrong: 0.1,
      overlayMid: 0.20,
      overlayWeak: 0.1,
    };
  }

  if (companyName.includes("company a")) {
    return {
      url: "/images/company-a.avif",
      position: "center",
      mobilePosition: "center",
      brightness: 0.98,
      overlayStrong: 0.1,
      overlayMid: 0.20,
      overlayWeak: 0.1,
    };
  }

  if (companyName.includes("company b")) {
    return {
      url: "/images/company-b.png",
      position: "right -160px center",
      mobilePosition: "right -90px center",
      brightness: 0.98,
      overlayStrong: 0.1,
      overlayMid: 0.20,
      overlayWeak: 0.1,
    };
  }

  if (companyName.includes("company c")) {
    return {
      url: "/images/company-c.avif",
      position: "right -220px center",
      mobilePosition: "right -120px center",
      brightness: 0.98,
      overlayStrong: 0.1,
      overlayMid: 0.20,
      overlayWeak: 0.1,
    };
  }

  if (companyName) {
    const pool = [
      {
        url: "/images/company-a.avif",
        position: "center",
        mobilePosition: "center",
        brightness: 0.98,
        overlayStrong: 0.1,
        overlayMid: 0.20,
        overlayWeak: 0.1,
      },
      {
        url: "/images/company-b.png",
        position: "right -160px center",
        mobilePosition: "right -90px center",
        brightness: 0.98,
        overlayStrong: 0.1,
        overlayMid: 0.20,
        overlayWeak: 0.1,
      },
      {
        url: "/images/company-c.avif",
        position: "right -220px center",
        mobilePosition: "right -120px center",
        brightness: 0.98,
        overlayStrong: 0.1,
        overlayMid: 0.20,
        overlayWeak: 0.1,
      },
    ];
    return pool[hashString(companyName) % pool.length];
  }

  return {
    url: "/images/default.avif",
    position: "center",
    mobilePosition: "center",
    brightness: 0.98,
    overlayStrong: 0.4,
    overlayMid: 0.35,
    overlayWeak: 0.3,
  };
};

const DashboardLayout = ({ children, pageTitle, rootClassName = "" }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const user = useAuthStore((state) => state.user);
  const bg = getDashboardBackground(user);

  const dashboardBgStyle = {
    "--sf-dashboard-bg-url": `url("${bg.url}")`,
    "--sf-dashboard-bg-position": bg.position,
    "--sf-dashboard-bg-position-mobile": bg.mobilePosition,
    "--sf-dashboard-bg-brightness": bg.brightness,
    ...(bg.overlayStrong ? { "--sf-dashboard-overlay-strong": bg.overlayStrong } : {}),
    ...(bg.overlayMid ? { "--sf-dashboard-overlay-mid": bg.overlayMid } : {}),
    ...(bg.overlayWeak ? { "--sf-dashboard-overlay-weak": bg.overlayWeak } : {}),
  };

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  const overlay = isSidebarOpen ? (
    <div
      className="fixed inset-0 bg-black/40 bg-opacity-50 z-10 md:hidden"
      onClick={toggleSidebar}
    />
  ) : null;

  return (
    <div
      className={`min-h-screen flex flex-col md:flex-row relative sf-dashboard-bg ${rootClassName}`}
      style={dashboardBgStyle}
    >
      <div className="md:hidden">
        <Sidebar isOpen={isSidebarOpen} isMobile={true} toggleSidebar={toggleSidebar} />
      </div>

      <div className="hidden md:block">
        <Sidebar isOpen={true} isMobile={false} toggleSidebar={toggleSidebar} />
      </div>

      {overlay}

      <div className="flex flex-col flex-1 md:ml-64">
        <Header toggleSidebar={toggleSidebar} pageTitle={pageTitle} />
        <UserRatingModal />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-[1400px]">{children}</div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
