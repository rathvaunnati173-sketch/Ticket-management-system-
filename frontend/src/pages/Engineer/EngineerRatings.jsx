import { useEffect, useMemo } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useEngineerStore } from "../../store/engineerStore";

const EngineerRatings = () => {
  const { assignedTickets, fetchAssignedTickets, isFetching } = useEngineerStore();

  useEffect(() => {
    fetchAssignedTickets({});
  }, [fetchAssignedTickets]);

  const ratedTickets = useMemo(
    () =>
      (assignedTickets || []).filter(
        (ticket) => ticket?.satisfaction?.rating !== undefined && ticket?.satisfaction?.rating !== null
      ),
    [assignedTickets]
  );

  return (
    <DashboardLayout pageTitle="Rate Engineer">
      <div className="rounded-lg bg-white shadow overflow-x-auto">
        <table className="w-full text-sm text-left border-collapse">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="px-4 py-3 text-xs uppercase">User</th>
              <th className="px-4 py-3 text-xs uppercase">Ticket</th>
              <th className="px-4 py-3 text-xs uppercase">Rating</th>
              <th className="px-4 py-3 text-xs uppercase">Feedback</th>
              <th className="px-4 py-3 text-xs uppercase">Rated At</th>
            </tr>
          </thead>
          <tbody>
            {!isFetching && ratedTickets.length === 0 && (
              <tr>
                <td colSpan="5" className="px-4 py-4 text-center text-gray-500">
                  No user ratings yet.
                </td>
              </tr>
            )}

            {ratedTickets.map((ticket) => (
              <tr key={ticket._id} className="border-t">
                <td className="px-4 py-3">{ticket.user?.name || "-"}</td>
                <td className="px-4 py-3">{ticket.title || "-"}</td>
                <td className="px-4 py-3">
                  <span className="inline-flex rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-800">
                    {ticket.satisfaction?.rating || 0}/5
                  </span>
                </td>
                <td className="px-4 py-3">{ticket.satisfaction?.feedback || "-"}</td>
                <td className="px-4 py-3">
                  {ticket.satisfaction?.ratedAt
                    ? new Date(ticket.satisfaction.ratedAt).toLocaleString()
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

export default EngineerRatings;

