import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import DashboardLayout from "../../components/DashboardLayout";
import { useTicketStore } from "../../store/ticketStore";

const CURRENCY_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

const formatCurrency = (value) => CURRENCY_FORMATTER.format(Number(value || 0));

const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const BillingPaymentDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getTicketDetails, submitPayment, isLoading } = useTicketStore();

  const [ticket, setTicket] = useState(null);
  const [transactionId, setTransactionId] = useState("");
  const [paymentScreenshot, setPaymentScreenshot] = useState(null);

  const loadTicket = async () => {
    const data = await getTicketDetails(id);
    setTicket(data);
  };

  useEffect(() => {
    loadTicket();
  }, [id]);

  const onPayNow = async () => {
    if (!ticket || !transactionId.trim() || !paymentScreenshot) return;
    await submitPayment(ticket._id, transactionId, paymentScreenshot);
    setTransactionId("");
    setPaymentScreenshot(null);
    await loadTicket();
  };

  if (!ticket) {
    return (
      <DashboardLayout pageTitle="Bill & Invoices">
        <div className="rounded-lg bg-white p-6 shadow">Loading bill...</div>
      </DashboardLayout>
    );
  }

  const taxableAmount = Number(ticket.billingAmount || 0);
  const cgst = taxableAmount * 0.09;
  const sgst = taxableAmount * 0.09;
  const total = taxableAmount + cgst + sgst;
  const billDate = formatDate(ticket.billingGeneratedDate || ticket.updatedAt || ticket.createdAt);
  const paymentStatusLower = String(ticket.paymentStatus || "").toLowerCase();
  const isPaymentSubmittedOrVerified =
    paymentStatusLower === "submitted" || paymentStatusLower === "verified";
  const canShowPayment =
    ticket.billingStatus === "Pending" &&
    Number(ticket.billingAmount || 0) > 0 &&
    !isPaymentSubmittedOrVerified;

  return (
    <DashboardLayout pageTitle="Invoices">
      <div className="space-y-4">
        <button
          onClick={() => navigate("/user/billing-payment")}
          className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
        >
          Back
        </button>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-center bg-[#6B8FA3] px-6 py-10 text-white">
            <p className="text-2xl font-extrabold uppercase tracking-wide">Billing Desk</p>
          </div>

          <div className="grid gap-4 p-6 md:grid-cols-2">
            <div className="rounded-lg bg-slate-100 p-4">
              <p className="mb-2 text-sm font-semibold text-[#5F7F95]">Billed by</p>
              <p className="text-sm font-semibold text-slate-900">Ticket Management System</p>
              <p className="text-sm text-slate-600">Main Admin Billing Team</p>
              <p className="text-sm text-slate-600">Ticket ID: {ticket._id?.slice(-8) || "-"}</p>
              <p className="text-sm text-slate-600">Date: {billDate}</p>
              <p className="mt-2 text-xs text-slate-500">GSTIN: 29ABCDE1234F1Z5</p>
            </div>

            <div className="rounded-lg bg-slate-100 p-4">
              <p className="mb-2 text-sm font-semibold text-[#5F7F95]">Billed to</p>
              <p className="text-sm font-semibold text-slate-900">{ticket.user?.name || "Customer"}</p>
              <p className="text-sm text-slate-600">Ticket: {ticket.title || "-"}</p>
              <p className="text-sm text-slate-600">Ticket ID: {ticket._id?.slice(-8) || "-"}</p>
              <p className="text-sm text-slate-600">Date: {billDate}</p>
              <p className="mt-2 text-xs text-slate-500">Category: {ticket.category || "General"}</p>
            </div>
          </div>

          <div className="px-6 pb-6">
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="bg-[#6B8FA3] text-white">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Item / Description</th>
                    <th className="px-4 py-3 text-left font-semibold">HSN</th>
                    <th className="px-4 py-3 text-left font-semibold">Qty</th>
                    <th className="px-4 py-3 text-left font-semibold">GST</th>
                    <th className="px-4 py-3 text-left font-semibold">Taxable Amount</th>
                    <th className="px-4 py-3 text-left font-semibold">SGST</th>
                    <th className="px-4 py-3 text-left font-semibold">CGST</th>
                    <th className="px-4 py-3 text-left font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-slate-200 bg-white">
                    <td className="px-4 py-3 text-slate-700">{ticket.title || "Ticket Service"}</td>
                    <td className="px-4 py-3 text-slate-700">9983</td>
                    <td className="px-4 py-3 text-slate-700">1</td>
                    <td className="px-4 py-3 text-slate-700">18%</td>
                    <td className="px-4 py-3 text-slate-700">{formatCurrency(taxableAmount)}</td>
                    <td className="px-4 py-3 text-slate-700">{formatCurrency(sgst)}</td>
                    <td className="px-4 py-3 text-slate-700">{formatCurrency(cgst)}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{formatCurrency(total)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="border-t border-slate-200 px-6 py-6">
            <div className="rounded-lg border border-slate-300 p-5">
              <h3 className="text-3xl font-semibold text-slate-900">Billing Payment</h3>
              <p className="mt-3 text-xl text-slate-700">
                Amount (Payable): <span className="font-semibold">Rs. {total.toFixed(2)}</span>
              </p>
              <p className="mt-2 text-base text-slate-600">
                Taxable Amount: <span className="font-semibold">Rs. {taxableAmount.toFixed(2)}</span>
              </p>
              <p className="mt-2 text-xl text-slate-700">Description: {ticket.billingDescription || "-"}</p>

              {canShowPayment ? (
                <>
                  <input
                    type="text"
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    placeholder="Transaction ID"
                    className="mt-4 w-full rounded border border-slate-300 px-3 py-2 text-base"
                  />
                  <div className="mt-4 flex flex-wrap items-center gap-4">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setPaymentScreenshot(e.target.files?.[0] || null)}
                      className="text-base"
                    />
                    <button
                      onClick={onPayNow}
                      disabled={isLoading || !transactionId.trim() || !paymentScreenshot}
                      className="rounded bg-[#5F7F95] px-6 py-2 text-2xl font-medium text-white hover:bg-[#4F6D83] disabled:opacity-60"
                    >
                      Pay Now
                    </button>
                  </div>
                </>
              ) : (
                <p className="mt-4 text-sm font-medium text-slate-700">
                  {paymentStatusLower === "submitted"
                    ? "Payment submitted. Waiting for verification."
                    : paymentStatusLower === "verified" || ticket.billingStatus === "Paid"
                      ? "Payment verified and bill is paid."
                      : "Billing is not pending for this ticket."}
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
};

export default BillingPaymentDetails;
