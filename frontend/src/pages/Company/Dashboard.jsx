import React from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useAuthStore } from "../../store/authStore";

const CompanyDashboard = () => {
  const { user } = useAuthStore();
  // Default to "Miss." so the welcome header doesn't show "Mr." when no title is set.
  const honorific = String(user?.honorific || "Miss.").trim();
  const name = String(user?.name || "Admin").trim();
  const pageTitle = `Welcome ${honorific} ${name}`;

  return (
    <DashboardLayout pageTitle={pageTitle}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-lg bg-white p-5 shadow border border-gray-100">
          <p className="text-sm text-gray-500">Admin</p>
          <p className="text-xl font-semibold text-gray-900 mt-1">{user?.name || "-"}</p>
          <p className="text-sm text-gray-500 mt-1">{user?.email || "-"}</p>
        </div>
        <div className="rounded-lg bg-white p-5 shadow border border-gray-100">
          <p className="text-sm text-gray-500">Role</p>
          <p className="text-xl font-semibold text-gray-900 mt-1">companyAdmin</p>
          <p className="text-sm text-gray-500 mt-1">Can manage engineers and company tickets</p>
        </div>
        <div className="rounded-lg bg-white p-5 shadow border border-gray-100">
          <p className="text-sm text-gray-500">Engineer Management</p>
          <p className="text-xl font-semibold text-gray-900 mt-1">Enabled</p>
          <p className="text-sm text-gray-500 mt-1">Use POST /company/add-engineer from protected UI/API</p>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default CompanyDashboard;
