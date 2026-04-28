import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import DashboardLayout from "../../components/DashboardLayout";
import { useEngineerStore } from "../../store/engineerStore";
import { formatTicketStatus } from "../../utils/formatTicketStatus";

const EngineerTicketDetails = () => {
  const { id } = useParams();
  const {
    currentTicket,
    getTicketDetails,
    startWork,
    updateStatus,
    uploadProof,
    deleteProof,
    addInternalComment,
    isLoading,
    isUpdatingStatus,
    isUploadingProof,
  } = useEngineerStore();

  const [comment, setComment] = useState("");
  const [statusReason, setStatusReason] = useState("");
  const [proofDescription, setProofDescription] = useState("");
  const [selectedProofFile, setSelectedProofFile] = useState(null);

  useEffect(() => {
    getTicketDetails(id);
  }, [id, getTicketDetails]);

  const handleStartWork = async () => {
    await startWork(id);
  };

  const handleStatusUpdate = async (newStatus) => {
    await updateStatus(id, newStatus, statusReason);
    setStatusReason("");
  };

  const handleProofUpload = async () => {
    if (!selectedProofFile) return;
    await uploadProof(id, selectedProofFile, proofDescription);
    setProofDescription("");
    setSelectedProofFile(null);
  };

  const handleDeleteProof = async (proofId) => {
    await deleteProof(id, proofId);
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (comment.trim()) {
      await addInternalComment(id, comment);
      setComment("");
    }
  };

  if (isLoading || !currentTicket) {
    return (
      <DashboardLayout pageTitle="Ticket Details">
        <div className="p-2">Loading...</div>
      </DashboardLayout>
    );
  }

  const normalizedStatus = String(currentTicket.status || "")
    .replace(/[\s_]+/g, "")
    .toLowerCase();

  return (
    <DashboardLayout pageTitle="Ticket Details">
      <div className="max-w-5xl">
        <h1 className="text-2xl font-bold mb-4">{currentTicket.title}</h1>

        <div className="bg-gray-50 p-4 rounded-lg mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="text-gray-600">Status:</span>
              <span className="ml-2 font-semibold">
                {formatTicketStatus(currentTicket.status)}
              </span>
            </div>
            <div>
              <span className="text-gray-600">Priority:</span>
              <span className="ml-2 font-semibold">{currentTicket.priority}</span>
            </div>
            <div>
              <span className="text-gray-600">Category:</span>
              <span className="ml-2 font-semibold">{currentTicket.category}</span>
            </div>
            <div>
              <span className="text-gray-600">Created:</span>
              <span className="ml-2 font-semibold">
                {new Date(currentTicket.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
          <div className="mt-4">
            <span className="text-gray-600">Description:</span>
            <p className="mt-1">{currentTicket.description}</p>
          </div>
        </div>

        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-3">Actions</h2>

          {(normalizedStatus === "assigned" || normalizedStatus === "reopened") && (
            <button
              onClick={handleStartWork}
              disabled={isUpdatingStatus}
              className="bg-[#5f7f95] text-white px-4 py-2 rounded hover:bg-[#4f6d83] disabled:opacity-50"
            >
              {isUpdatingStatus ? "Starting..." : normalizedStatus === "reopened" ? "Resume Work" : "Start Work"}
            </button>
          )}

          {normalizedStatus === "inprogress" && (
            <div className="space-y-3">
              <div>
                <input
                  type="text"
                  placeholder="Reason for status change (optional)"
                  value={statusReason}
                  onChange={(e) => setStatusReason(e.target.value)}
                  className="border rounded px-3 py-2 w-full mb-2"
                />
                <button
                  onClick={() => handleStatusUpdate("Solved")}
                  disabled={isUpdatingStatus}
                  className="bg-[#5f7f95] text-white px-4 py-2 rounded hover:bg-[#4f6d83] disabled:opacity-50"
                >
                  {isUpdatingStatus ? "Updating..." : "Mark as Solved"}
                </button>
              </div>
            </div>
          )}
        </div>

        {(normalizedStatus === "inprogress" ||
          normalizedStatus === "waitingforuserconfirmation") && (
          <div className="mb-6">
            <h2 className="text-lg font-semibold mb-3">Upload Proof</h2>
            <input
              type="text"
              placeholder="Description of proof"
              value={proofDescription}
              onChange={(e) => setProofDescription(e.target.value)}
              className="border rounded px-3 py-2 w-full mb-2"
            />
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-block bg-[#5f7f95] text-white hover:bg-[#4f6d83] px-4 py-2 rounded font-semibold cursor-pointer">
                Choose File
                <input
                  type="file"
                  onChange={(e) => setSelectedProofFile(e.target.files?.[0] || null)}
                  disabled={isUploadingProof}
                  accept="image/*,.pdf,.doc,.docx"
                  className="hidden"
                />
              </label>
              <span className="text-sm text-gray-600">
                {selectedProofFile ? selectedProofFile.name : "No file chosen"}
              </span>
              <button
                onClick={handleProofUpload}
                disabled={isUploadingProof || !selectedProofFile}
                className="bg-[#5f7f95] text-white px-4 py-2 rounded hover:bg-[#4f6d83] disabled:opacity-50"
              >
                {isUploadingProof ? "Uploading..." : "Upload Proof"}
              </button>
            </div>
          </div>
        )}

        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-3">Uploaded Proof Files</h2>
          {!currentTicket.proofs?.length ? (
            <p className="text-sm text-gray-500">No proofs uploaded yet.</p>
          ) : (
            <div className="space-y-2">
              {currentTicket.proofs.map((proof) => (
                <div key={proof._id} className="border rounded p-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">{proof.originalName || "Proof File"}</p>
                    <p className="text-xs text-gray-500">
                      {proof.createdAt ? new Date(proof.createdAt).toLocaleString() : "-"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {proof.publicUrl ? (
                      <a
                        href={proof.publicUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 hover:underline text-sm"
                      >
                        Open
                      </a>
                    ) : null}
                    <button
                      onClick={() => handleDeleteProof(proof._id)}
                      className="bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700 text-sm"
                    >
                      Delete Proof
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-3">Internal Comments</h2>

          <form onSubmit={handleAddComment} className="mb-4">
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Add internal comment (visible to engineers and boss only)"
              className="border rounded px-3 py-2 w-full h-24"
            />
            <button
              type="submit"
              className="mt-2 bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700"
            >
              Add Comment
            </button>
          </form>

          <div className="space-y-3">
            {currentTicket.internalComments?.map((commentItem, index) => (
              <div key={index} className="bg-yellow-50 p-3 rounded">
                <p className="text-sm text-gray-600">
                  {commentItem.author?.name || "Unknown"} - {" "}
                  {new Date(commentItem.createdAt).toLocaleString()}
                </p>
                <p className="mt-1">{commentItem.text}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-3">Status History</h2>
          <div className="space-y-2">
            {currentTicket.statusHistory?.map((history, index) => (
              <div key={index} className="flex justify-between text-sm border-b pb-2">
                <span>
                  {formatTicketStatus(history.previousStatus)} -&gt;{" "}
                  {formatTicketStatus(history.currentStatus)}
                </span>
                <span className="text-gray-500">
                  {history.changedBy?.name} - {new Date(history.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default EngineerTicketDetails;
