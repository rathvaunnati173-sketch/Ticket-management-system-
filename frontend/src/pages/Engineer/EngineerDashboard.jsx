import { useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  Clock3,
  Layers,
  ListChecks,
  TrendingUp,
} from "lucide-react";
import DashboardLayout from "../../components/DashboardLayout";
import { useEngineerStore } from "../../store/engineerStore";
import { useNotificationStore } from "../../store/notificationStore";
import { useAuthStore } from "../../store/authStore";

const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString();
};

const statusBadgeClass = (status) => {
  const normalized = String(status || "")
    .replace(/[\s_]+/g, "")
    .toLowerCase();
  if (normalized === "resolved") return "bg-emerald-100 text-emerald-700";
  if (normalized === "inprogress") return "bg-sky-100 text-sky-700";
  if (normalized === "assigned") return "bg-amber-100 text-amber-800";
  return "bg-slate-100 text-slate-700";
};

const priorityBadgeClass = (priority) => {
  const normalized = String(priority || "").trim().toLowerCase();
  if (normalized === "critical") return "bg-rose-100 text-rose-800";
  if (normalized === "high") return "bg-orange-100 text-orange-800";
  if (normalized === "medium") return "bg-yellow-100 text-yellow-800";
  return "bg-emerald-100 text-emerald-700";
};

const StatCard = ({ title, value, icon: Icon, tone, helper }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{title}</p>
        <p className="mt-2 text-3xl font-semibold text-slate-900">{value}</p>
        <p className="mt-1 text-xs text-slate-500">{helper}</p>
      </div>
      <div className={`rounded-xl p-2 ${tone}`}>
        <Icon className="h-5 w-5" />
      </div>
    </div>
  </div>
);

const EngineerDashboard = () => {
  const user = useAuthStore((state) => state.user);
  const statistics = useEngineerStore((state) => state.statistics);
  const assignedTickets = useEngineerStore((state) => state.assignedTickets);
  const isFetching = useEngineerStore((state) => state.isFetching);
  const getStatistics = useEngineerStore((state) => state.getStatistics);
  const fetchAssignedTickets = useEngineerStore((state) => state.fetchAssignedTickets);
  const startPolling = useNotificationStore((state) => state.startPolling);
  const stopPolling = useNotificationStore((state) => state.stopPolling);
  const pollingIntervalRef = useRef(null);

  useEffect(() => {
    getStatistics();
    fetchAssignedTickets({});

    pollingIntervalRef.current = startPolling(30000);
    return () => {
      if (pollingIntervalRef.current) {
        stopPolling(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    };
  }, []);

  const insights = useMemo(() => {
    const sourceTickets = Array.isArray(assignedTickets) ? assignedTickets : [];
    const normalizeStatus = (status) =>
      String(status || "")
        .trim()
        .replace(/[\s_]+/g, "")
        .toLowerCase();

    const normalizePriority = (priority) => String(priority || "").trim().toLowerCase();

    const activeTickets = sourceTickets.filter((ticket) => {
      const status = normalizeStatus(ticket?.status);
      return status && status !== "closed" && status !== "resolved";
    });

    const criticalCount = activeTickets.filter(
      (ticket) => normalizePriority(ticket?.priority) === "critical"
    ).length;

    const highCount = activeTickets.filter((ticket) => {
      const priority = normalizePriority(ticket?.priority);
      return priority === "high" || priority === "critical";
    }).length;

    const inProgressCount = activeTickets.filter(
      (ticket) => normalizeStatus(ticket?.status) === "inprogress"
    ).length;

    return {
      criticalCount,
      highCount,
      inProgressCount,
      recentTickets: sourceTickets.slice(0, 6),
    };
  }, [assignedTickets]);

  const resolutionHealth = useMemo(() => {
    const avgMs = Number(statistics?.breakdown?.avgResolutionTime || 0);
    if (!avgMs) return { value: "-", helper: "Avg resolution time" };
    const hours = avgMs / (1000 * 60 * 60);
    const formatted = hours >= 10 ? `${Math.round(hours)}h` : `${Math.round(hours * 10) / 10}h`;
    return { value: formatted, helper: "Avg resolution time" };
  }, [statistics?.breakdown?.avgResolutionTime]);

  const stats = [
    {
      title: "Assigned",
      value: Array.isArray(assignedTickets) ? assignedTickets.length : 0,
      icon: ListChecks,
      tone: "bg-indigo-100 text-indigo-700",
      helper: "Total tickets in your queue",
    },
    {
      title: "Resolved",
      value: statistics?.ticketsResolved || 0,
      icon: CheckCircle2,
      tone: "bg-emerald-100 text-emerald-700",
      helper: "Tickets closed successfully",
    },
    {
      title: "In Progress",
      value: statistics?.breakdown?.inProgress || insights.inProgressCount,
      icon: Clock3,
      tone: "bg-sky-100 text-sky-700",
      helper: "Currently being worked on",
    },
    {
      title: "Rating",
      value: `${statistics?.satisfactionRating || 0}/5`,
      icon: TrendingUp,
      tone: "bg-amber-100 text-amber-700",
      helper: "Average customer satisfaction",
    },
  ];

  return (
    <DashboardLayout pageTitle={`Welcome ${user?.name || "Engineer"}`}>
      <div className="space-y-6">
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((item) => (
            <StatCard key={item.title} {...item} />
          ))}
        </section>

        <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-slate-700">
              <AlertTriangle className="h-4 w-4 text-rose-600" />
              <h2 className="text-sm font-semibold">Urgent Queue</h2>
            </div>
            <p className="mt-3 text-3xl font-semibold text-slate-900">{insights.criticalCount}</p>
            <p className="mt-1 text-xs text-slate-500">Critical tickets requiring immediate action</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-slate-700">
              <Layers className="h-4 w-4 text-orange-600" />
              <h2 className="text-sm font-semibold">High Priority</h2>
            </div>
            <p className="mt-3 text-3xl font-semibold text-slate-900">{insights.highCount}</p>
            <p className="mt-1 text-xs text-slate-500">Important tickets in active queue</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-slate-700">
              <BadgeCheck className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm font-semibold">Resolution Health</h2>
            </div>
            <p className="mt-3 text-3xl font-semibold text-slate-900">{resolutionHealth.value}</p>
            <p className="mt-1 text-xs text-slate-500">{resolutionHealth.helper}</p>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">Latest Assignments</h2>
            <Link to="/engineer/tickets" className="text-sm font-medium text-cyan-700 hover:text-cyan-800">
              View all
            </Link>
          </div>

          {isFetching ? (
            <div className="p-5 text-sm text-slate-500">Loading assigned tickets...</div>
          ) : insights.recentTickets.length === 0 ? (
            <div className="p-5 text-sm text-slate-500">No tickets assigned yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Ticket
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Category
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Priority
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Status
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Created
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {insights.recentTickets.map((ticket) => (
                    <tr key={ticket._id} className="hover:bg-slate-50">
                      <td className="px-5 py-4 text-sm">
                        <Link
                          to={`/engineer/tickets/${ticket._id}`}
                          className="font-medium text-slate-900 hover:text-cyan-700"
                        >
                          {ticket.title}
                        </Link>
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-600">{ticket.category || "-"}</td>
                      <td className="px-5 py-4 text-sm">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${priorityBadgeClass(ticket.priority)}`}>
                          {ticket.priority || "Low"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-sm">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusBadgeClass(ticket.status)}`}>
                          {ticket.status || "Assigned"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-600">{formatDate(ticket.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
};

export default EngineerDashboard;
