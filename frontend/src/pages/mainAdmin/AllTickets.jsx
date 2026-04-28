import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../../components/DashboardLayout";
import { useMainAdminStore } from "../../store/mainAdminStore";

const MainAdminAllTickets = () => {
  const { allTickets, allTicketsPagination, fetchAllTickets, isLoading } = useMainAdminStore();
  const [page, setPage] = useState(1);
  const limit = 25;

  useEffect(() => {
    fetchAllTickets({ page, limit });
  }, [fetchAllTickets, page]);

  const tickets = useMemo(() => allTickets || [], [allTickets]);
  const totalPages = allTicketsPagination?.pages || 1;
  const canPrev = page > 1;
  const canNext = page < totalPages;

  const formatDateTime = (value) => (value ? new Date(value).toLocaleString() : "-");

  return (
    <DashboardLayout pageTitle="All Tickets (Main Admin)">
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <div className="flex flex-col gap-2 p-4 border-b md:flex-row md:items-center md:justify-between">
          <h3 className="text-lg font-semibold">All Tickets</h3>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <button
              className="rounded border border-gray-200 px-3 py-1.5 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!canPrev || isLoading}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            >
              Prev
            </button>
            <span>
              Page {page} / {totalPages}
            </span>
            <button
              className="rounded border border-gray-200 px-3 py-1.5 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!canNext || isLoading}
              onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
            >
              Next
            </button>
          </div>
        </div>

        <table className="w-full min-w-[980px] text-sm text-left border-collapse">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="px-4 py-3 text-xs uppercase">Ticket ID</th>
              <th className="px-4 py-3 text-xs uppercase">Title</th>
              <th className="px-4 py-3 text-xs uppercase">User</th>
              <th className="px-4 py-3 text-xs uppercase">Company</th>
              <th className="px-4 py-3 text-xs uppercase">Assigned Engineer</th>
              <th className="px-4 py-3 text-xs uppercase">Status</th>
              <th className="px-4 py-3 text-xs uppercase">Created</th>
            </tr>
          </thead>
          <tbody>
            {tickets.length === 0 && (
              <tr>
                <td colSpan="7" className="px-4 py-6 text-center text-gray-500">
                  No tickets found.
                </td>
              </tr>
            )}
            {tickets.map((ticket) => {
              const ticketId = String(ticket?._id || "");
              return (
                <tr key={ticketId} className="border-t">
                  <td className="px-4 py-3 font-mono text-xs text-gray-700" title={ticketId}>
                    <Link to={`/tickets/${ticketId}`} className="text-blue-600 hover:underline">
                      {ticketId}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-gray-900">{ticket?.title || "-"}</td>
                  <td className="px-4 py-3 text-gray-700">{ticket?.user?.name || "-"}</td>
                  <td className="px-4 py-3 text-gray-700">{ticket?.serviceProvider?.name || "-"}</td>
                  <td className="px-4 py-3 text-gray-700">{ticket?.assignedTo?.name || "-"}</td>
                  <td className="px-4 py-3 text-gray-700">{ticket?.status || "-"}</td>
                  <td className="px-4 py-3 text-gray-700">{formatDateTime(ticket?.createdAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
};

export default MainAdminAllTickets;

