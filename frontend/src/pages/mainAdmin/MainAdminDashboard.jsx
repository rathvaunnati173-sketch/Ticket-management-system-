import { useEffect } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../../components/DashboardLayout";
import { useMainAdminStore } from "../../store/mainAdminStore";
import { useAuthStore } from "../../store/authStore";

const MainAdminDashboard = () => {
  const { reports, fetchReports } = useMainAdminStore();
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  return (
    <DashboardLayout
      pageTitle="Dashboard"
      rootClassName="sf-main-admin-dashboard-bg"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="rounded-lg bg-white p-4 shadow">
          <p className="text-sm text-gray-500">Total Tickets</p>
          <p className="text-2xl font-semibold">{reports?.totalTickets || 0}</p>
        </div>
        <div className="rounded-lg bg-white p-4 shadow">
          <p className="text-sm text-gray-500">Total Revenue</p>
          <p className="text-2xl font-semibold">Rs. {Number(reports?.totalRevenue || 0).toFixed(2)}</p>
        </div>
        <div className="rounded-lg bg-white p-4 shadow">
          <p className="text-sm text-gray-500">Pending Payments</p>
          <p className="text-2xl font-semibold">{reports?.pendingPaymentsCount || 0}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link
          to="/main-admin/billing"
          className="rounded-lg bg-white p-5 shadow hover:shadow-md border border-gray-100 no-underline"
        >
          <h3 className="text-lg font-semibold text-gray-900">Billing Management</h3>
          <p className="mt-2 text-sm text-gray-600">
            Generate billing for tickets approved by users.
          </p>
        </Link>
        <Link
          to="/main-admin/payments"
          className="rounded-lg bg-white p-5 shadow hover:shadow-md border border-gray-100 no-underline"
        >
          <h3 className="text-lg font-semibold text-gray-900">Payment Verification</h3>
          <p className="mt-2 text-sm text-gray-600">
            Verify submitted payment screenshots and close tickets.
          </p>
        </Link>
        <Link
          to="/main-admin/companies/register"
          className="rounded-lg bg-white p-5 shadow hover:shadow-md border border-gray-100 no-underline"
        >
          <h3 className="text-lg font-semibold text-gray-900">Register Company</h3>
          <p className="mt-2 text-sm text-gray-600">
            Create a new company and invite its Company Admin via a password setup link.
          </p>
        </Link>
      </div>
    </DashboardLayout>
  );
};

export default MainAdminDashboard;
