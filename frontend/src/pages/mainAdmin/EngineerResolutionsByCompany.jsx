import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import DashboardLayout from "../../components/DashboardLayout";
import api, { isUnauthorizedError } from "../../lib/api.js";

const MainAdminEngineerResolutionsByCompany = () => {
  const { companyId } = useParams();
  const [isLoading, setIsLoading] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [resolutions, setResolutions] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchResolutions = async () => {
      const id = String(companyId || "").trim();
      if (!id) return;

      setIsLoading(true);
      setError("");
      try {
        const response = await api.get(`/resolutions/company/${id}`);
        if (!isMounted) return;

        setCompanyName(response.data?.company?.name || "");
        setResolutions(response.data?.resolutions || []);
      } catch (err) {
        if (!isMounted) return;

        const message =
          err?.response?.data?.message || "Error fetching engineer resolutions";
        setError(message);
        if (!isUnauthorizedError(err)) {
          console.error(message);
        }
        setCompanyName("");
        setResolutions([]);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchResolutions();

    return () => {
      isMounted = false;
    };
  }, [companyId]);

  const formatDateTime = (value) => (value ? new Date(value).toLocaleString() : "-");
  const records = Array.isArray(resolutions) ? resolutions : [];

  return (
    <DashboardLayout pageTitle="Engineer Resolutions">
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <div className="flex flex-col gap-2 p-4 border-b md:flex-row md:items-center md:justify-between">
          <h3 className="text-lg font-semibold">
            Engineer Resolutions - {companyName || "Company"}
          </h3>
          <div className="text-sm text-gray-600">
            {isLoading ? "Loading..." : `${records.length} record(s)`}
          </div>
        </div>

        {error && <div className="px-4 py-6 text-center text-red-600">{error}</div>}

        {!error && !isLoading && records.length === 0 && (
          <div className="px-4 py-6 text-center text-gray-500">No Data Found</div>
        )}

        {!error && records.length > 0 && (
          <table className="w-full min-w-[1180px] text-sm text-left border-collapse">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="px-4 py-3 text-xs uppercase">Ticket ID</th>
              <th className="px-4 py-3 text-xs uppercase">Title</th>
              <th className="px-4 py-3 text-xs uppercase">User Name</th>
              <th className="px-4 py-3 text-xs uppercase">Company Name</th>
              <th className="px-4 py-3 text-xs uppercase">Assigned Engineer</th>
              <th className="px-4 py-3 text-xs uppercase">Engineer Comment</th>
              <th className="px-4 py-3 text-xs uppercase">Status</th>
              <th className="px-4 py-3 text-xs uppercase">Created Date</th>
              <th className="px-4 py-3 text-xs uppercase">Action</th>
            </tr>
          </thead>
          <tbody>
            {records.map((ticket) => {
              const ticketId = String(ticket?._id || "");
              const fallbackProof = (ticket.proofs || []).find((proof) => proof?.publicUrl);
              const proofUrl = ticket.engineerProofImage || fallbackProof?.publicUrl || "";

              return (
                <tr key={ticketId} className="border-t">
                  <td className="px-4 py-3 font-mono text-xs text-gray-700" title={ticketId}>
                    <Link to={`/tickets/${ticketId}`} className="text-blue-600 hover:underline">
                      {ticketId}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-gray-900">{ticket?.title || "-"}</td>
                  <td className="px-4 py-3 text-gray-700">{ticket?.user?.name || "-"}</td>
                  <td className="px-4 py-3 text-gray-700">
                    {ticket?.serviceProvider?.name || companyName || "-"}
                  </td>
                  <td className="px-4 py-3 text-gray-700">{ticket?.assignedTo?.name || "-"}</td>
                  <td className="px-4 py-3 text-gray-700">{ticket?.engineerComment || "-"}</td>
                  <td className="px-4 py-3 text-gray-700">{ticket?.status || "-"}</td>
                  <td className="px-4 py-3 text-gray-700">
                    {formatDateTime(ticket?.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {proofUrl ? (
                      <a
                        href={proofUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center rounded border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-900 no-underline hover:bg-gray-50"
                      >
                        View Proof
                      </a>
                    ) : (
                      <span className="text-xs text-gray-500">-</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
          </table>
        )}
      </div>
    </DashboardLayout>
  );
};

export default MainAdminEngineerResolutionsByCompany;
