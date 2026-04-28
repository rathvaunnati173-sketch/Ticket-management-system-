import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../../components/DashboardLayout";
import { useMainAdminStore } from "../../store/mainAdminStore";

const MainAdminReports = () => {
  const { reports, fetchReports } = useMainAdminStore();
  const [ticketPage, setTicketPage] = useState(1);
  const ticketLimit = 25;

  useEffect(() => {
    fetchReports({ page: ticketPage, limit: ticketLimit });
  }, [fetchReports, ticketPage]);

  const ticketList = useMemo(() => reports?.ticketList || [], [reports]);
  const pagination = reports?.ticketListPagination || null;

  const formatDateTime = (value) => (value ? new Date(value).toLocaleString() : "-");
  const formatMoney = (value) => `Rs. ${Number(value || 0).toFixed(2)}`;

  const totalPages = pagination?.pages || 1;
  const canPrev = ticketPage > 1;
  const canNext = ticketPage < totalPages;

  return (
    <DashboardLayout pageTitle="Main Admin Reports">
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-sm text-gray-500">Total Users</p>
          <p className="text-2xl font-semibold">{reports?.totalUsers || 0}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-sm text-gray-500">Total Companies</p>
          <p className="text-2xl font-semibold">{reports?.totalCompanies || 0}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-sm text-gray-500">Total Engineers</p>
          <p className="text-2xl font-semibold">{reports?.totalEngineers || 0}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-sm text-gray-500">Total Tickets</p>
          <p className="text-2xl font-semibold">{reports?.totalTickets || 0}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-sm text-gray-500">Assigned Tickets</p>
          <p className="text-2xl font-semibold">{reports?.assignedTicketsCount || 0}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-sm text-gray-500">Total Revenue</p>
          <p className="text-2xl font-semibold">{formatMoney(reports?.totalRevenue)}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-sm text-gray-500">Total Paid Amount</p>
          <p className="text-2xl font-semibold">{formatMoney(reports?.totalPaidAmount)}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-sm text-gray-500">Pending Payments</p>
          <p className="text-2xl font-semibold">{reports?.pendingPaymentsCount || 0}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-sm text-gray-500">Reopened Tickets</p>
          <p className="text-2xl font-semibold">{reports?.reopenedTicketsCount || 0}</p>
        </div>
      </div>

      <div className="bg-white p-4 rounded-lg shadow">
        <h3 className="font-semibold mb-3">Monthly Revenue</h3>
        {(reports?.monthlyRevenue || []).length === 0 ? (
          <p className="text-sm text-gray-500">No monthly revenue data.</p>
        ) : (
          <div className="space-y-2">
            {reports.monthlyRevenue.map((row) => (
              <div key={`${row._id?.year}-${row._id?.month}`} className="flex justify-between text-sm">
                <span>
                  {row._id?.month}/{row._id?.year}
                </span>
                <span className="font-semibold">Rs. {Number(row.amount || 0).toFixed(2)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 bg-white rounded-lg shadow overflow-x-auto">
        <div className="flex flex-col gap-2 p-4 border-b md:flex-row md:items-center md:justify-between">
          <h3 className="text-lg font-semibold">All Tickets</h3>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <button
              className="rounded border border-gray-200 px-3 py-1.5 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!canPrev}
              onClick={() => setTicketPage((prev) => Math.max(1, prev - 1))}
            >
              Prev
            </button>
            <span>
              Page {ticketPage} / {totalPages}
            </span>
            <button
              className="rounded border border-gray-200 px-3 py-1.5 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!canNext}
              onClick={() => setTicketPage((prev) => Math.min(totalPages, prev + 1))}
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
            {ticketList.length === 0 && (
              <tr>
                <td colSpan="7" className="px-4 py-6 text-center text-gray-500">
                  No tickets found.
                </td>
              </tr>
            )}
            {ticketList.map((ticket) => {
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

export default MainAdminReports;
