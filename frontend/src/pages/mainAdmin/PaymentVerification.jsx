import { useEffect } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useMainAdminStore } from "../../store/mainAdminStore";

const PaymentVerification = () => {
  const { submittedPayments, fetchSubmittedPayments, verifyPayment, isLoading } =
    useMainAdminStore();

  useEffect(() => {
    fetchSubmittedPayments();
  }, [fetchSubmittedPayments]);

  const onVerify = async (ticketId) => {
    await verifyPayment(ticketId);
    await fetchSubmittedPayments();
  };

  return (
    <DashboardLayout pageTitle="Payment Verification">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {submittedPayments.length === 0 && (
          <div className="bg-white p-5 rounded-lg shadow text-gray-500">
            No submitted payments.
          </div>
        )}

        {submittedPayments.map((ticket) => {
          const paymentStatusNormalized = String(ticket.paymentStatus || "").trim().toLowerCase();
          const isSubmitted = paymentStatusNormalized === "submitted";
          return (
            <div key={ticket._id} className="bg-white p-5 rounded-lg shadow border border-gray-100">
            <h3 className="text-lg font-semibold">{ticket.title}</h3>
            <p className="text-xs text-gray-500 mt-1">Ticket ID: {ticket._id?.slice(-8) || "-"}</p>
            <p className="text-sm text-gray-600 mt-1">User: {ticket.user?.name || "-"}</p>
            <p className="text-sm text-gray-600">Category: {ticket.category || "-"}</p>
            <p className="text-sm text-gray-600">
              Created: {ticket.createdAt ? new Date(ticket.createdAt).toLocaleString() : "-"}
            </p>
            <p className="text-sm text-gray-600">
              Billing Date:{" "}
              {ticket.billingGeneratedDate ? new Date(ticket.billingGeneratedDate).toLocaleString() : "-"}
            </p>
            <p className="text-sm text-gray-600 font-medium mt-2">
              Billing Amount: Rs. {Number(ticket.billingAmount || 0).toFixed(2)}
            </p>
            <p className="text-sm text-gray-600">Billing Description: {ticket.billingDescription || "-"}</p>
            <p className="text-sm text-gray-600">Transaction ID: {ticket.transactionId || "-"}</p>
            <p className="text-sm text-gray-600">
              Payment Date:{" "}
              {ticket.paymentDate ? new Date(ticket.paymentDate).toLocaleString() : "-"}
            </p>
            <p className="text-sm text-gray-600">
              Status: {ticket.status || "-"} | Billing: {ticket.billingStatus || "-"} | Payment:{" "}
              {ticket.paymentStatus || "-"}
            </p>

            {ticket.paymentScreenshot ? (
              <div className="mt-3 space-y-2">
                <img
                  src={ticket.paymentScreenshot}
                  alt="Payment proof"
                  className="max-h-48 rounded border border-gray-200"
                />
              </div>
            ) : null}

            {isSubmitted ? (
              <button
                disabled={isLoading}
                onClick={() => onVerify(ticket._id)}
                className="mt-4 bg-green-600 text-white px-4 py-2 rounded disabled:opacity-60"
              >
                Verify Payment
              </button>
            ) : (
              <div className="mt-4">
                <span className="inline-flex rounded-full bg-green-100 px-3 py-1 text-sm font-medium text-green-700">
                  Payment Status: {ticket.paymentStatus || "Unknown"}
                </span>
              </div>
            )}
            </div>
          );
        })}
      </div>
    </DashboardLayout>
  );
};

export default PaymentVerification;
