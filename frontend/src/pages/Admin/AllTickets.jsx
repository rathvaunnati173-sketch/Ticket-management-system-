import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Clock, CheckCircle, Activity, OctagonX, Flag } from "lucide-react";
import DashboardLayout from "../../components/DashboardLayout";
import { useBossStore } from "../../store/bossStore";

const StatusBadge = ({ status }) => {
  const safeStatus = (status || "").toLowerCase();
  let badgeClass = "bg-gray-100 text-gray-800";
  let icon = null;

  if (safeStatus === "open") {
    badgeClass = "bg-blue-100 text-blue-800";
    icon = <Clock className="w-3 h-3 mr-1" />;
  } else if (safeStatus === "assigned") {
    badgeClass = "bg-purple-100 text-purple-800";
    icon = <Clock className="w-3 h-3 mr-1" />;
  } else if (safeStatus === "in progress") {
    badgeClass = "bg-yellow-100 text-yellow-800";
    icon = <Activity className="w-3 h-3 mr-1" />;
  } else if (safeStatus === "resolved") {
    badgeClass = "bg-green-100 text-green-800";
    icon = <CheckCircle className="w-3 h-3 mr-1" />;
  } else if (safeStatus === "closed") {
    badgeClass = "bg-amber-100 text-amber-800";
    icon = <OctagonX className="w-3 h-3 mr-1" />;
  }

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium ${badgeClass}`}>
      {icon}
      {status || "Unknown"}
    </span>
  );
};

const PriorityBadge = ({ priority }) => {
  const safePriority = (priority || "").toLowerCase();
  let badgeClass = "bg-green-500/80 text-white";

  if (safePriority === "medium") badgeClass = "bg-yellow-500/80 text-white";
  if (safePriority === "high") badgeClass = "bg-orange-500/80 text-white";
  if (safePriority === "critical") badgeClass = "bg-red-500/80 text-white animate-pulse";

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium ${badgeClass}`}>
      <Flag className="w-4 h-4 mr-1" />
      {priority || "Low"}
    </span>
  );
};

const AllTickets = () => {
  const { tickets, fetchAllTickets } = useBossStore();

  useEffect(() => {
    fetchAllTickets();
  }, [fetchAllTickets]);

  return (
    <DashboardLayout pageTitle="All Tickets">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold">Tickets</h2>
      </div>

      <div className="overflow-x-auto bg-white shadow rounded-lg">
        <table className="w-full text-sm text-left border-collapse">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="px-4 py-4 text-xs tracking-wider uppercase">Ticket Title</th>
              <th className="px-4 py-4 text-xs uppercase tracking-wider">User Name</th>
              <th className="px-4 py-4 text-xs uppercase tracking-wider">Status</th>
              <th className="px-4 py-4 text-xs uppercase tracking-wider">Category</th>
              <th className="px-4 py-4 text-xs uppercase tracking-wider">Engineer</th>
              <th className="px-4 py-4 text-xs uppercase tracking-wider">Priority</th>
              <th className="px-4 py-4 text-xs uppercase tracking-wider">Proof</th>
              <th className="px-4 py-4 text-xs uppercase tracking-wider">Created</th>
            </tr>
          </thead>
          <tbody>
            {tickets.length === 0 && (
              <tr>
                <td colSpan="8" className="text-center font-semibold text-gray-500 py-4">
                  No tickets found.
                </td>
              </tr>
            )}

            {tickets.map((ticket) => (
              <tr key={ticket._id} className="border-t border-gray-300 hover:bg-gray-50">
                <td className="px-4 py-5">
                  <Link to={`/tickets/${ticket._id}`} className="text-[#0F52BA]/70 hover:text-[#0F52BA]/90 text-md">
                    {ticket?.title}
                  </Link>
                </td>
                <td className="px-4 py-3 text-gray-700 font-medium">
                  {ticket?.user?.name || "-"}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={ticket?.status} />
                </td>
                <td className="px-4 py-3 text-gray-500 font-semibold">
                  {ticket?.category}
                </td>
                <td className="px-4 py-3 text-gray-700 font-medium">
                  {ticket?.assignedTo?.name ? (
                    <span>
                      {ticket.assignedTo.name}
                      {ticket?.assignedTo?.specialization ? (
                        <span className="text-xs text-gray-500"> ({ticket.assignedTo.specialization})</span>
                      ) : null}
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-gray-600 bg-gray-100 px-2 py-1 rounded">
                      Unassigned
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <PriorityBadge priority={ticket?.priority} />
                </td>
                <td className="px-4 py-3">
                  {ticket?.proofs?.length ? (
                    <span className="text-xs font-semibold text-green-700 bg-green-100 px-2 py-1 rounded">
                      {(ticket.proofs || []).filter((proof) => proof.isVerified).length}/{ticket.proofs.length} Verified
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-gray-600 bg-gray-100 px-2 py-1 rounded">
                      No Proof
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-gray-500 font-semibold">
                  {ticket?.createdAt
                    ? new Date(ticket.createdAt).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })
                    : "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
};

export default AllTickets;
