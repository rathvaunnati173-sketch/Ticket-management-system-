import { useEffect } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useMainAdminStore } from "../../store/mainAdminStore";

const MainAdminEngineerProofs = () => {
  const { proofTickets, fetchProofTickets, isLoading } = useMainAdminStore();

  useEffect(() => {
    fetchProofTickets();
  }, [fetchProofTickets]);

  return (
    <DashboardLayout pageTitle="Engineer Resolution Proofs">
      <div className="space-y-4">
        {!isLoading && proofTickets.length === 0 && (
          <div className="bg-white rounded-lg border border-gray-100 shadow p-5 text-gray-500">
            No engineer proof uploads found.
          </div>
        )}

        {proofTickets.map((ticket) => {
          const fallbackProof = (ticket.proofs || []).find((proof) => proof?.publicUrl);
          const proofUrl = ticket.engineerProofImage || fallbackProof?.publicUrl || "";
          return (
            <div key={ticket._id} className="bg-white rounded-lg border border-gray-100 shadow p-5">
              <h3 className="text-lg font-semibold text-gray-900">{ticket.title}</h3>
              <p className="text-sm text-gray-600 mt-1">
                User: {ticket.user?.name || "-"} | Engineer: {ticket.assignedTo?.name || "-"}
              </p>
              <p className="text-sm text-gray-700 mt-3">
                <span className="font-medium">Engineer Comment:</span>{" "}
                {ticket.engineerComment || "No comment provided"}
              </p>
              {proofUrl ? (
                <a
                  href={proofUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block mt-2 text-blue-600 hover:underline text-sm"
                >
                  Open Uploaded File
                </a>
              ) : (
                <p className="text-sm text-gray-500 mt-2">No file available.</p>
              )}
            </div>
          );
        })}
      </div>
    </DashboardLayout>
  );
};

export default MainAdminEngineerProofs;
