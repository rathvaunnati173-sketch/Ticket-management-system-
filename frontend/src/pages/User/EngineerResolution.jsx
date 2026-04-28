import { useEffect } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../../components/DashboardLayout";
import { useTicketStore } from "../../store/ticketStore";

const EngineerResolution = () => {
  const { tickets, fetchUserTickets } = useTicketStore();

  useEffect(() => {
    fetchUserTickets();
  }, [fetchUserTickets]);

  const pendingAcknowledgmentTickets = (tickets || []).filter(
    (ticket) => String(ticket.status || "").toLowerCase() === "waitingforuserconfirmation"
  );

  return (
    <DashboardLayout pageTitle="User Acknowledgment">
      <div className="space-y-4">
        {pendingAcknowledgmentTickets.length === 0 && (
          <div className="bg-white rounded-lg border border-gray-100 shadow p-5 text-gray-500">
            No tickets are waiting for your acknowledgment.
          </div>
        )}

        {pendingAcknowledgmentTickets.map((ticket) => (
          <div key={ticket._id} className="bg-white rounded-lg border border-gray-100 shadow p-5">
            <h3 className="text-lg font-semibold text-gray-900">{ticket.title}</h3>
            <p className="text-sm text-gray-600 mt-1">
              Status: {ticket.status} | Solved:{" "}
              {ticket.solvedAt || ticket.resolvedAt
                ? new Date(ticket.solvedAt || ticket.resolvedAt).toLocaleString()
                : "-"}
            </p>
            <p className="text-sm text-gray-600 mt-1">
              Category: {ticket.category || "-"} | Priority: {ticket.priority || "-"}
            </p>
            <p className="text-sm text-gray-600 mt-1">
              Created: {ticket.createdAt ? new Date(ticket.createdAt).toLocaleString() : "-"}
            </p>
            <p className="text-sm text-gray-700 mt-2">
              <span className="font-medium">Issue:</span> {ticket.description || "-"}
            </p>

            <p className="text-sm text-gray-800 mt-3">
              <span className="font-medium">Engineer Comment:</span>{" "}
              {ticket.engineerComment || "No comment provided"}
            </p>

            {(ticket.engineerProofImage || (ticket.proofs || []).find((proof) => proof?.publicUrl)?.publicUrl) ? (
              <div className="mt-3">
                <img
                  src={
                    ticket.engineerProofImage ||
                    (ticket.proofs || []).find((proof) => proof?.publicUrl)?.publicUrl
                  }
                  alt="Engineer proof"
                  className="max-h-64 rounded border"
                />
              </div>
            ) : (
              <p className="text-sm text-gray-500 mt-2">No proof image uploaded.</p>
            )}

            <div className="mt-4 flex items-center gap-3">
              <Link
                to={`/tickets/${ticket._id}?ack=1`}
                className="inline-flex items-center rounded bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Open and Acknowledge
              </Link>
              <span className="text-sm font-medium text-amber-700">
                Please open details page and click YES/NO.
              </span>
            </div>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
};

export default EngineerResolution;

