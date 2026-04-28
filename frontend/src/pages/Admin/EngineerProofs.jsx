import { useEffect } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../../components/DashboardLayout";
import { useBossStore } from "../../store/bossStore";

const EngineerProofs = () => {
  const { proofQueue, fetchProofQueue, verifyProofById, isLoading } = useBossStore();
  const visibleProofs = proofQueue.filter((proof) => proof.ticket?._id);

  useEffect(() => {
    fetchProofQueue({ verification: "all", limit: 100 });
  }, [fetchProofQueue]);

  const handleVerify = async (proofId) => {
    const verificationNotes = window.prompt("Verification note (optional):", "");
    await verifyProofById(proofId, verificationNotes || "");
    await fetchProofQueue({ verification: "all", limit: 100 });
  };

  return (
    <DashboardLayout pageTitle="Engineer Solved Ticket With Proof">
      <div className="rounded-lg bg-white shadow overflow-x-auto">
        <table className="w-full text-sm text-left border-collapse">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="px-4 py-3 text-xs uppercase">Ticket</th>
              <th className="px-4 py-3 text-xs uppercase">Engineer</th>
              <th className="px-4 py-3 text-xs uppercase">Uploaded At</th>
              <th className="px-4 py-3 text-xs uppercase">Proof</th>
              <th className="px-4 py-3 text-xs uppercase">Verify</th>
            </tr>
          </thead>
          <tbody>
            {visibleProofs.length === 0 && !isLoading && (
              <tr>
                <td colSpan="5" className="px-4 py-4 text-center text-gray-500">
                  No proof uploads found.
                </td>
              </tr>
            )}
            {visibleProofs.map((proof) => (
              <tr key={proof._id} className="border-t">
                <td className="px-4 py-3">
                  <div className="font-medium">{proof.ticket?.title}</div>
                  <Link to={`/tickets/${proof.ticket._id}`} className="text-blue-600">
                    View Ticket
                  </Link>
                </td>
                <td className="px-4 py-3">{proof.uploadedBy?.name || "-"}</td>
                <td className="px-4 py-3">
                  {proof.createdAt
                    ? new Date(proof.createdAt).toLocaleString("en-US")
                    : "-"}
                </td>
                <td className="px-4 py-3">
                  {proof.publicUrl ? (
                    <a className="text-blue-600" href={proof.publicUrl} target="_blank" rel="noreferrer">
                      Open File
                    </a>
                  ) : (
                    <span className="text-gray-500">Unavailable</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {proof.isVerified ? (
                    <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs">Verified</span>
                  ) : (
                    <button
                      onClick={() => handleVerify(proof._id)}
                      className="bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700"
                    >
                      Verify
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
};

export default EngineerProofs;
