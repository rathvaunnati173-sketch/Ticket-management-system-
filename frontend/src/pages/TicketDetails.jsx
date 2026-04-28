import React, { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import DashboardLayout from "../components/DashboardLayout";
import { useTicketStore } from "../store/ticketStore";
import { useEngineerStore } from "../store/engineerStore";
import { useBossStore } from "../store/bossStore";
import { useMainAdminStore } from "../store/mainAdminStore";
import { useAuthStore } from "../store/authStore";
import { ArrowLeft, Loader } from "lucide-react";

const TicketDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuthStore();

  const {
    getTicketDetails: getUserTicket,
    confirmTicket,
    reopenTicket,
    deleteTicket: deleteUserTicket,
  } = useTicketStore();

  const {
    getTicketDetails: getEngineerTicket,
    startWork,
    updateStatus,
    uploadProof,
    addInternalComment,
  } = useEngineerStore();

  const {
    getTicketDetails: getBossTicket,
    assignTicket,
    closeTicket,
    fetchEngineers,
  } = useBossStore();

  const { getTicketDetails: getMainAdminTicket } = useMainAdminStore();

  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(false);
  const [internalText, setInternalText] = useState("");
  const [newStatus, setNewStatus] = useState("");
  const [assignTo, setAssignTo] = useState("");
  const [engineersList, setEngineersList] = useState([]);
  const [proofComment, setProofComment] = useState("");
  const [reopenComment, setReopenComment] = useState("");
  const [isSubmittingAck, setIsSubmittingAck] = useState(false);
  const [loadError, setLoadError] = useState("");

  const isEngineerRole = ["engineer", "sp_engineer", "Engineer"].includes(user?.role);
  const isMainAdminRole = user?.role === "mainAdmin";
  const isBossRole = [
    "boss",
    "admin",
    "Admin",
    "sp_admin",
    "sp_manager",
    "companyAdmin",
  ].includes(user?.role);
  const isUserRole = ["user", "client_user"].includes(user?.role);

  const statusOptions = ["In Progress", "Solved"];

  const loadTicket = async () => {
    setLoading(true);
    setLoadError("");
    try {
      let data;
      if (isEngineerRole) {
        data = await getEngineerTicket(id);
      } else if (isMainAdminRole) {
        data = await getMainAdminTicket(id);
      } else if (isBossRole) {
        data = await getBossTicket(id);
        const engineers = await fetchEngineers();
        setEngineersList(engineers || []);
      } else {
        data = await getUserTicket(id);
      }
      setTicket(data);
      setAssignTo(data?.assignedTo?._id || "");
    } catch (error) {
      setTicket(null);
      setLoadError(error?.response?.data?.message || "Unable to load ticket details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role) loadTicket();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, user?.role]);

  const formatDate = (value) => (value ? new Date(value).toLocaleString() : "-");
  const normalizedStatus = String(ticket?.status || "")
    .replace(/[\s_]+/g, "")
    .toLowerCase();
  const canAcknowledgeByStatus =
    normalizedStatus === "waitingforuserconfirmation" || normalizedStatus === "resolved";

  const showAckFromSidebar = new URLSearchParams(location.search).get("ack") === "1";
  const canShowYesNo = canAcknowledgeByStatus && showAckFromSidebar;

  const proofCandidates = Array.isArray(ticket?.proofFiles)
    ? ticket.proofFiles
    : Array.isArray(ticket?.proofs)
      ? ticket.proofs
      : [];

  const proofItems = proofCandidates.reduce((acc, proof, index) => {
    const publicUrl = String(proof?.publicUrl || "").trim();
    if (!publicUrl) return acc;

    if (acc.some((item) => String(item.publicUrl || "").trim() === publicUrl)) {
      return acc;
    }

    acc.push({
      _id: String(proof?._id || `proof-${index}`),
      publicUrl,
      originalName: String(proof?.originalName || "").trim() || `Proof ${index + 1}`,
      createdAt: proof?.createdAt || null,
      isVerified: Boolean(proof?.isVerified),
    });
    return acc;
  }, []);

  const legacyProofUrl = String(ticket?.engineerProofImage || "").trim();
  if (
    legacyProofUrl &&
    !proofItems.some((item) => String(item.publicUrl || "").trim() === legacyProofUrl)
  ) {
    proofItems.push({
      _id: "legacy-proof",
      publicUrl: legacyProofUrl,
      originalName: "Engineer Proof",
      createdAt: ticket?.solvedAt || ticket?.resolvedAt || ticket?.updatedAt || ticket?.createdAt || null,
      isVerified: false,
    });
  }

  const onInternalComment = async () => {
    if (!internalText.trim()) return;
    await addInternalComment(ticket._id, internalText);
    setInternalText("");
    await loadTicket();
  };

  const onUploadProof = async (file) => {
    if (!file) return;
    await uploadProof(ticket._id, file, proofComment);
    await loadTicket();
  };

  const onUpdateStatus = async () => {
    if (!newStatus) return;
    await updateStatus(ticket._id, newStatus, "", proofComment);
    setNewStatus("");
    await loadTicket();
  };

  const onStartWork = async () => {
    await startWork(ticket._id);
    await loadTicket();
  };

  const onConfirmYes = async () => {
    if (isSubmittingAck) return;
    setIsSubmittingAck(true);
    const previousTicket = ticket;
    setTicket((prev) =>
      prev
        ? {
            ...prev,
            status: "Approved by User",
          }
        : prev
    );
    try {
      const updatedTicket = await confirmTicket(ticket._id);
      if (updatedTicket) {
        setTicket(updatedTicket);
      }
    } catch (error) {
      setTicket(previousTicket);
      throw error;
    } finally {
      setIsSubmittingAck(false);
    }
  };

  const onConfirmNo = async () => {
    if (isSubmittingAck) return;
    setIsSubmittingAck(true);
    try {
      await reopenTicket(ticket._id, reopenComment);
      setReopenComment("");
      await loadTicket();
    } finally {
      setIsSubmittingAck(false);
    }
  };

  const onAssignBoss = async () => {
    if (!assignTo) return;
    await assignTicket(ticket._id, assignTo);
    await loadTicket();
  };

  const onCloseBoss = async () => {
    await closeTicket(ticket._id);
    await loadTicket();
  };

  const onDeleteTicket = async () => {
    if (!window.confirm("Delete this ticket?")) return;
    await deleteUserTicket(ticket._id);
    navigate("/user/tickets");
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <Loader className="animate-spin size-10 text-blue-500" />
      </div>
    );
  }

  if (!ticket) {
    return (
      <DashboardLayout pageTitle="Ticket Details">
        <div className="max-w-3xl mx-auto bg-white p-6 rounded-lg shadow">
          <p className="text-red-600 font-medium mb-4">{loadError || "Unable to load ticket details."}</p>
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center text-gray-600 hover:text-gray-800"
          >
            <ArrowLeft className="w-4 h-4 mr-1" /> Back
          </button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout pageTitle="Ticket Details">
      <div className="max-w-4xl mx-auto bg-white p-6 rounded-lg shadow">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center text-gray-500 hover:text-gray-700 mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-1" /> Back
        </button>

        <h1 className="text-2xl font-semibold mb-2">{ticket.title}</h1>
        <p className="text-sm text-gray-600 mb-1">Status: {ticket.status}</p>
        <p className="text-sm text-gray-600 mb-1">Created: {formatDate(ticket.createdAt)}</p>
        <p className="text-sm text-gray-600 mb-1">Solved: {formatDate(ticket.solvedAt || ticket.resolvedAt)}</p>
        <p className="text-gray-700 mt-3 mb-5">{ticket.description}</p>

        <div className="border rounded p-4 mb-6">
          <h3 className="font-semibold mb-2">Engineer Resolution</h3>
          <p className="text-sm text-gray-700 mb-3">
            <span className="font-medium">Engineer Comment:</span> {ticket.engineerComment || "-"}
          </p>
          {proofItems.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {proofItems.map((proof, index) => (
                <a
                  key={proof._id}
                  href={proof.publicUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center rounded border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-900 no-underline hover:bg-gray-50"
                  title={proof.originalName}
                >
                  {proofItems.length > 1 ? `View Proof ${index + 1}` : "View Proof"}
                </a>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500">No proof uploaded.</p>
          )}
        </div>

        {isUserRole && (
          <div className="space-y-5 mb-6">
            {canShowYesNo && (
              <div className="border rounded p-4">
                <h3 className="font-semibold mb-3">Is the issue resolved?</h3>
                <div className="flex gap-3 mb-3">
                  <button
                    onClick={onConfirmYes}
                    disabled={isSubmittingAck}
                    className="bg-green-600 text-white px-4 py-2 rounded disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    YES
                  </button>
                  <button
                    onClick={onConfirmNo}
                    disabled={isSubmittingAck}
                    className="bg-red-600 text-white px-4 py-2 rounded disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    NO
                  </button>
                </div>
                <textarea
                  value={reopenComment}
                  onChange={(e) => setReopenComment(e.target.value)}
                  disabled={isSubmittingAck}
                  placeholder="Optional reason if not resolved"
                  className="w-full border rounded p-2 text-sm disabled:opacity-60"
                />
              </div>
            )}

            <button onClick={onDeleteTicket} className="text-red-600 hover:underline">
              Delete Ticket
            </button>
          </div>
        )}

        {isEngineerRole && (
          <div className="space-y-4 mb-6">
            {normalizedStatus === "assigned" && (
              <button
                onClick={onStartWork}
                className="bg-[#5f7f95] text-white px-4 py-2 rounded hover:bg-[#4f6d83]"
              >
                Start Work
              </button>
            )}

            {normalizedStatus === "inprogress" && (
              <div className="border rounded p-4">
                <h3 className="font-semibold mb-2">Solve Ticket</h3>
                <textarea
                  value={proofComment}
                  onChange={(e) => setProofComment(e.target.value)}
                  placeholder="Engineer comment (required when solved)"
                  className="w-full border rounded p-2 text-sm mb-2"
                />
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => onUploadProof(e.target.files?.[0])}
                  className="mb-3"
                />
                <div className="flex gap-2">
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="border rounded p-2"
                  >
                    <option value="">Select status</option>
                    {statusOptions.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                  <button onClick={onUpdateStatus} className="bg-green-600 text-white px-4 py-2 rounded">
                    Update Status
                  </button>
                </div>
              </div>
            )}

            <div>
              <textarea
                value={internalText}
                onChange={(e) => setInternalText(e.target.value)}
                placeholder="Internal comment"
                className="w-full border rounded p-2 text-sm mb-2"
              />
              <button onClick={onInternalComment} className="bg-blue-600 text-white px-4 py-2 rounded">
                Add Internal Comment
              </button>
            </div>
          </div>
        )}

        {isBossRole && (
          <div className="space-y-4 mb-6">
            <div>
              <h3 className="font-semibold mb-2">Assign Engineer</h3>
              <select
                value={assignTo}
                onChange={(e) => setAssignTo(e.target.value)}
                className="border p-2 rounded mr-2"
              >
                <option value="">Select engineer</option>
                {engineersList.map((eng) => (
                  <option key={eng._id} value={eng._id}>
                    {eng.name}
                  </option>
                ))}
              </select>
              <button
                onClick={onAssignBoss}
                className="bg-[#5f7f95] text-white px-4 py-2 rounded hover:bg-[#4f6d83]"
              >
                Assign
              </button>
            </div>
            {normalizedStatus !== "closed" && (
              <button onClick={onCloseBoss} className="bg-red-600 text-white px-4 py-2 rounded">
                Close Ticket
              </button>
            )}
          </div>
        )}

      </div>
    </DashboardLayout>
  );
};

export default TicketDetails;


