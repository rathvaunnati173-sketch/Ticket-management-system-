import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Clock, CheckCircle, Activity, OctagonX, Flag } from "lucide-react";
import DashboardLayout from "../../components/DashboardLayout";
import { useTicketStore } from "../../store/ticketStore";

const StatusBadge = ({ status }) => {
  const safeStatus = (status || "").toLowerCase();

  let badgeClass = "";
  let icon = null;

  switch (safeStatus) {
    case "open":
      badgeClass = "bg-blue-100 text-blue-800";
      icon = <Clock className="w-3 h-3 mr-1" />;
      break;
    case "assigned":
      badgeClass = "bg-purple-100 text-purple-800";
      icon = <Clock className="w-3 h-3 mr-1" />;
      break;
    case "in progress":
      badgeClass = "bg-yellow-100 text-yellow-800";
      icon = <Activity className="w-3 h-3 mr-1" />;
      break;
    case "resolved":
      badgeClass = "bg-green-100 text-green-800";
      icon = <CheckCircle className="w-3 h-3 mr-1" />;
      break;
    case "closed":
      badgeClass = "bg-amber-100 text-amber-800";
      icon = <OctagonX className="w-3 h-3 mr-1" />;
      break;
    default:
      badgeClass = "bg-gray-100 text-gray-800";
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

const MyTickets = () => {
  const { fetchUserTickets, tickets = [] } = useTicketStore();

  useEffect(() => {
    fetchUserTickets();
  }, [fetchUserTickets]);

  return (
    <DashboardLayout pageTitle="My Tickets">
      <div className="p-2">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Tickets</h2>
          <Link
            to="/user/tickets/create"
            className="bg-[#4e7c90] hover:bg-[#4e7c90]/90 text-white text-sm px-4 py-2 rounded-md font-semibold flex items-center gap-1"
          >
            <span className="text-lg">+</span> New Ticket
          </Link>
        </div>

        <div className="overflow-x-auto bg-white shadow rounded-lg">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                <th className="px-4 py-4 text-xs uppercase">Ticket Title</th>
                <th className="px-4 py-4 text-xs uppercase">Status</th>
                <th className="px-4 py-4 text-xs uppercase">Category</th>
                <th className="px-4 py-4 text-xs uppercase">Priority</th>
                <th className="px-4 py-4 text-xs uppercase">Proof</th>
                <th className="px-4 py-4 text-xs uppercase">Created</th>
                <th className="px-4 py-4 text-xs uppercase">Action</th>
              </tr>
            </thead>
            <tbody>
              {tickets.length === 0 && (
                <tr>
                  <td colSpan="7" className="text-center font-semibold text-gray-500 py-4">
                    No tickets found.
                  </td>
                </tr>
              )}

              {tickets.map((ticket) => (
                <tr key={ticket._id} className="border-t border-gray-300 hover:bg-gray-50">
                  <td className="px-4 py-5">
                    <Link
                      to={`/tickets/${ticket._id}`}
                      className="text-[#0F52BA]/70 hover:text-[#0F52BA]/90 font-medium text-md"
                    >
                      {ticket?.title || "Untitled"}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={ticket?.status} />
                  </td>
                  <td className="px-4 py-3 text-gray-500 font-semibold">
                    {ticket?.category || "General"}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <PriorityBadge priority={ticket?.priority} />
                  </td>
                  <td className="px-4 py-3">
                    {ticket?.proofCount > 0 ? (
                      <span className="text-xs font-semibold text-green-700 bg-green-100 px-2 py-1 rounded">
                        {ticket?.verifiedProofCount || 0}/{ticket?.proofCount} Verified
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
                  <td className="px-4 py-3">
                    <Link to={`/tickets/${ticket._id}`} className="text-blue-600 hover:underline">
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default MyTickets;
