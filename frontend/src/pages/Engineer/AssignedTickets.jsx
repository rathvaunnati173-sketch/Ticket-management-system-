import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Filter, Search, Ticket } from "lucide-react";
import DashboardLayout from "../../components/DashboardLayout";
import { useEngineerStore } from "../../store/engineerStore";

const statusBadgeClass = (status) => {
  if (status === "Resolved") return "bg-emerald-100 text-emerald-700";
  if (status === "In Progress") return "bg-sky-100 text-sky-700";
  if (status === "Assigned") return "bg-amber-100 text-amber-800";
  return "bg-slate-100 text-slate-700";
};

const priorityBadgeClass = (priority) => {
  if (priority === "Critical") return "bg-rose-100 text-rose-800";
  if (priority === "High") return "bg-orange-100 text-orange-800";
  if (priority === "Medium") return "bg-yellow-100 text-yellow-800";
  return "bg-emerald-100 text-emerald-700";
};

const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString();
};

const AssignedTickets = () => {
  const { assignedTickets, fetchAssignedTickets, isFetching } = useEngineerStore();
  const [filters, setFilters] = useState({
    status: "",
    priority: "",
  });
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchAssignedTickets(filters);
  }, [filters, fetchAssignedTickets]);

  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const filteredTickets = useMemo(() => {
    if (!search.trim()) return assignedTickets;
    const keyword = search.toLowerCase();
    return assignedTickets.filter((ticket) => {
      const title = ticket.title?.toLowerCase() || "";
      const category = ticket.category?.toLowerCase() || "";
      const id = ticket._id?.toLowerCase() || "";
      return title.includes(keyword) || category.includes(keyword) || id.includes(keyword);
    });
  }, [assignedTickets, search]);

  const totalCount = assignedTickets.length;
  const inProgressCount = assignedTickets.filter((t) => t.status === "In Progress").length;
  const highPriorityCount = assignedTickets.filter(
    (t) => t.priority === "High" || t.priority === "Critical"
  ).length;

  return (
    <DashboardLayout pageTitle="Assigned Tickets">
      <div className="space-y-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-slate-900">Assigned Tickets</h1>
              <p className="mt-1 text-sm text-slate-500">
                Review, filter, and open tickets assigned to you.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-slate-50 px-4 py-3">
                <p className="text-xs uppercase tracking-wide text-slate-500">Total</p>
                <p className="mt-1 text-xl font-semibold text-slate-900">{totalCount}</p>
              </div>
              <div className="rounded-xl bg-sky-50 px-4 py-3">
                <p className="text-xs uppercase tracking-wide text-slate-500">In Progress</p>
                <p className="mt-1 text-xl font-semibold text-sky-700">{inProgressCount}</p>
              </div>
              <div className="rounded-xl bg-orange-50 px-4 py-3">
                <p className="text-xs uppercase tracking-wide text-slate-500">High/Critical</p>
                <p className="mt-1 text-xl font-semibold text-orange-700">{highPriorityCount}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2 text-slate-700">
            <Filter className="h-4 w-4" />
            <h2 className="text-sm font-semibold">Filters</h2>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-600">Search</label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by title, category, or ticket id"
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-cyan-600"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Status</label>
              <select
                name="status"
                value={filters.status}
                onChange={handleFilterChange}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-cyan-600"
              >
                <option value="">All Status</option>
                <option value="Assigned">Assigned</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Priority</label>
              <select
                name="priority"
                value={filters.priority}
                onChange={handleFilterChange}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-cyan-600"
              >
                <option value="">All Priority</option>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">Ticket Queue</h2>
          </div>

          {isFetching ? (
            <div className="p-6 text-sm text-slate-500">Loading assigned tickets...</div>
          ) : filteredTickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-10 text-center">
              <div className="rounded-full bg-slate-100 p-3">
                <Ticket className="h-5 w-5 text-slate-500" />
              </div>
              <p className="mt-3 text-sm font-medium text-slate-700">No tickets found</p>
              <p className="mt-1 text-xs text-slate-500">Try clearing filters or changing your search.</p>
            </div>
          ) : (
            <div className="space-y-3 p-4 sm:p-5">
              {filteredTickets.map((ticket) => (
                <div
                  key={ticket._id}
                  className="rounded-xl border border-slate-200 p-4 transition hover:border-cyan-300 hover:bg-slate-50"
                >
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div>
                      <Link
                        to={`/engineer/tickets/${ticket._id}`}
                        className="text-base font-semibold text-slate-900 hover:text-cyan-700"
                      >
                        {ticket.title}
                      </Link>
                      <p className="mt-1 text-sm text-slate-600">{ticket.category || "General"}</p>
                      <p className="mt-2 text-xs text-slate-500">Ticket ID: {ticket._id}</p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${priorityBadgeClass(
                          ticket.priority
                        )}`}
                      >
                        {ticket.priority || "Low"}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusBadgeClass(
                          ticket.status
                        )}`}
                      >
                        {ticket.status || "Assigned"}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
                    <span>Created: {formatDate(ticket.createdAt)}</span>
                    <span>Resolved: {formatDate(ticket.resolvedAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
};

export default AssignedTickets;
