import { useEffect, useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useMainAdminStore } from "../../store/mainAdminStore";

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

const BillingManagement = () => {
  const { billingTickets, fetchBillingTickets, generateBilling, isLoading } = useMainAdminStore();
  const [drafts, setDrafts] = useState({});

  useEffect(() => {
    fetchBillingTickets();
  }, [fetchBillingTickets]);

  const updateDraft = (ticketId, key, value) => {
    setDrafts((prev) => ({
      ...prev,
      [ticketId]: {
        ...prev[ticketId],
        [key]: value,
      },
    }));
  };

  const onGenerate = async (ticketId) => {
    const draft = drafts[ticketId] || {};
    await generateBilling(ticketId, {
      billingAmount: Number(draft.billingAmount || 0),
      billingDescription: draft.billingDescription || "",
    });
    await fetchBillingTickets();
  };

  return (
    <DashboardLayout pageTitle="Billing Management">
      <div className="space-y-6">
        {billingTickets.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <p className="text-base text-slate-600">
              No billing tickets. Only ApprovedByUser or Reopened tickets with engineer proof
              appear here.
            </p>
          </div>
        )}

        {billingTickets.map((ticket) => {
          const draft = drafts[ticket._id] || {};
          const rawAmount = draft.billingAmount ?? ticket.billingAmount ?? "";
          const amountNumber = Number(rawAmount || 0);
          const taxableAmount = amountNumber;
          const cgst = taxableAmount * 0.09;
          const sgst = taxableAmount * 0.09;
          const total = taxableAmount + cgst + sgst;
          const billDate = formatDate(
            ticket.billingGeneratedDate || ticket.updatedAt || ticket.createdAt
          );
          const proofFiles = Array.isArray(ticket.proofFiles) ? ticket.proofFiles : [];
          const hasProof =
            Boolean(ticket.hasProof) ||
            proofFiles.length > 0 ||
            ((Array.isArray(ticket.proofs) && ticket.proofs.length > 0) ||
              Boolean(String(ticket.engineerProofImage || "").trim()));
          const billAlreadyGenerated =
            Number(ticket.billingAmount || 0) > 0 ||
            ["Pending", "Paid"].includes(ticket.billingStatus) ||
            ["Submitted", "Verified"].includes(ticket.paymentStatus);

          return (
            <section
              key={ticket._id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="flex items-center justify-center bg-[#6B8FA3] px-6 py-10 text-white">
                <div className="text-center">
                  <p className="text-2xl font-extrabold uppercase tracking-wide">Billing Desk</p>
                </div>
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
                <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="mb-2 text-sm font-semibold text-slate-800">Engineer Proof</p>
                  {hasProof ? (
                    <div className="flex flex-wrap gap-2">
                      {proofFiles.map((proof, index) => (
                        <a
                          key={proof._id || `${ticket._id}-proof-${index}`}
                          href={proof.publicUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded bg-[#5F7F95] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#4F6D83]"
                        >
                          {proof.originalName || `Proof ${index + 1}`}
                        </a>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500">No proof uploaded yet.</p>
                  )}
                </div>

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

              <div className="grid gap-6 border-t border-slate-200 px-6 py-6 lg:grid-cols-2">
                <div className="space-y-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Bill Amount (Before Tax)</label>
                    <input
                      type="number"
                      min="0"
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-200"
                      value={rawAmount}
                      onChange={(e) => updateDraft(ticket._id, "billingAmount", e.target.value)}
                      placeholder="Enter taxable amount"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Description / Notes</label>
                    <textarea
                      className="min-h-[92px] w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-200"
                      value={draft.billingDescription || ""}
                      onChange={(e) => updateDraft(ticket._id, "billingDescription", e.target.value)}
                      placeholder="Add billing details"
                    />
                  </div>
                </div>

                <div className="rounded-lg bg-slate-50 p-4">
                  <p className="mb-3 text-base font-semibold text-slate-900">Summary</p>
                  <div className="space-y-2 text-sm text-slate-700">
                    <div className="flex items-center justify-between">
                      <span>Sub Total</span>
                      <span>{formatCurrency(taxableAmount)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>CGST (9%)</span>
                      <span>{formatCurrency(cgst)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>SGST (9%)</span>
                      <span>{formatCurrency(sgst)}</span>
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t border-slate-300 pt-2 text-base font-semibold text-slate-900">
                      <span>Total</span>
                      <span>{formatCurrency(total)}</span>
                    </div>
                  </div>

                  <button
                    disabled={isLoading || amountNumber <= 0 || !hasProof}
                    onClick={() => onGenerate(ticket._id)}
                    className="mt-5 w-full rounded-md bg-[#5F7F95] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4F6D83] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Generate Bill
                  </button>
                  {!hasProof && !billAlreadyGenerated && (
                    <p className="mt-2 text-xs text-red-600">
                      Engineer proof is required before generating billing.
                    </p>
                  )}
                  {billAlreadyGenerated && (
                    <p className="mt-2 text-xs text-emerald-700">
                      Billing already generated for this ticket.
                    </p>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </DashboardLayout>
  );
};

export default BillingManagement;
