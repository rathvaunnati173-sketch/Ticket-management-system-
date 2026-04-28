import DashboardLayout from "../../components/DashboardLayout";
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Users, ClipboardList } from "lucide-react";
import { useBossStore } from "../../store/bossStore";
import { useAuthStore } from "../../store/authStore";

const AdminDashboard = () => {
  const { engineers, tickets, fetchEngineers, fetchAllTickets } = useBossStore();
  const { user } = useAuthStore();
  // Default to "Miss." so the welcome header doesn't show "Mr." when no title is set.
  const honorific = String(user?.honorific || "Miss.").trim();
  const name = String(user?.name || "Admin").trim();
  const pageTitle = `Welcome ${honorific} ${name}`;

  useEffect(() => {
    fetchEngineers();
    fetchAllTickets();
  }, [fetchEngineers, fetchAllTickets]);

  const cards = [
    {
      title: "All Ticket View",
      description: "Track all tickets and check their current status.",
      icon: ClipboardList,
      to: "/admin/tickets",
    },
    {
      title: "Manage Engineers",
      description: "Add, view, and manage engineer accounts for your company.",
      icon: Users,
      to: "/admin/users",
    },
  ];

  return (
    <DashboardLayout
      pageTitle={pageTitle}
      rootClassName="sf-admin-dashboard-bg"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="rounded-lg bg-white p-4 shadow">
          <p className="text-sm text-gray-500">Total Tickets</p>
          <p className="text-2xl font-semibold">{tickets?.length || 0}</p>
        </div>
        <div className="rounded-lg bg-white p-4 shadow">
          <p className="text-sm text-gray-500">Total Engineers</p>
          <p className="text-2xl font-semibold">{engineers?.length || 0}</p>
        </div>
        <div className="rounded-lg bg-white p-4 shadow">
          <p className="text-sm text-gray-500">Available Engineers</p>
          <p className="text-2xl font-semibold">
            {engineers?.filter(
              (engineer) =>
                engineer?.stats?.isAvailable ?? engineer?.engineerStats?.isAvailable
            ).length || 0}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              to={card.to}
              className="rounded-lg bg-white p-5 shadow hover:shadow-md transition-shadow border border-gray-100 no-underline"
            >
              <div className="flex items-center gap-3">
                <div className="rounded-md bg-blue-50 p-2 text-blue-700">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900">{card.title}</h3>
              </div>
              <p className="mt-2 text-sm text-gray-600">{card.description}</p>
            </Link>
          );
        })}
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
