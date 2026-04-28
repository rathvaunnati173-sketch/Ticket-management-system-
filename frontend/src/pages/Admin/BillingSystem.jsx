import { useEffect, useMemo, useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useBossStore } from "../../store/bossStore";

const BillingSystem = () => {
  const {
    tickets,
    billingRecords,
    isLoading,
    fetchAllTickets,
    fetchBillingRecords,
    issueInvoice,
    markInvoicePaid,
  } = useBossStore();

  const [selectedTicketId, setSelectedTicketId] = useState("");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    fetchAllTickets({ limit: 100 });
    fetchBillingRecords({ status: "all", limit: 100 });
  }, [fetchAllTickets, fetchBillingRecords]);

  const invoiceCandidates = useMemo(
    () => tickets.filter((ticket) => !ticket?.invoice?.issued),
    [tickets]
  );

  const handleIssueInvoice = async (event) => {
    event.preventDefault();
    if (!selectedTicketId || !amount) return;

    await issueInvoice(selectedTicketId, {
      amount: Number(amount),
      notes,
    });

    setSelectedTicketId("");
    setAmount("");
    setNotes("");
    await fetchAllTickets({ limit: 100 });
    await fetchBillingRecords({ status: "all", limit: 100 });
  };

  const handleMarkPaid = async (ticketId) => {
    const paymentProof = window.prompt("Enter payment proof/reference (optional):", "");
    await markInvoicePaid(ticketId, {
      paymentMethod: "Online",
      paymentProof: paymentProof || "",
    });
    await fetchBillingRecords({ status: "all", limit: 100 });
    await fetchAllTickets({ limit: 100 });
  };

  return (
    <DashboardLayout pageTitle="Billing System">
      <div className="rounded-lg bg-white shadow p-5 mb-6">
        <h2 className="text-lg font-semibold mb-3">Create Bill</h2>
        <form className="grid grid-cols-1 md:grid-cols-4 gap-3" onSubmit={handleIssueInvoice}>
          <select
            className="border rounded px-3 py-2"
            value={selectedTicketId}
            onChange={(event) => setSelectedTicketId(event.target.value)}
            required
          >
            <option value="">Select Ticket</option>
            {invoiceCandidates.map((ticket) => (
              <option key={ticket._id} value={ticket._id}>
                {ticket.title}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="1"
            className="border rounded px-3 py-2"
            placeholder="Amount"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            required
          />
          <input
            className="border rounded px-3 py-2"
            placeholder="Notes (optional)"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
          <button
            type="submit"
            className="bg-[#4e7c90] text-white rounded px-3 py-2 hover:bg-[#3f6677]"
            disabled={isLoading}
          >
            Issue Bill
          </button>
        </form>
      </div>

      <div className="rounded-lg bg-white shadow overflow-x-auto">
        <table className="w-full text-sm text-left border-collapse">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="px-4 py-3 text-xs uppercase">Ticket</th>
              <th className="px-4 py-3 text-xs uppercase">User</th>
              <th className="px-4 py-3 text-xs uppercase">Amount</th>
              <th className="px-4 py-3 text-xs uppercase">Invoice Status</th>
              <th className="px-4 py-3 text-xs uppercase">Ticket Status</th>
              <th className="px-4 py-3 text-xs uppercase">Action</th>
            </tr>
          </thead>
          <tbody>
            {billingRecords.length === 0 && (
              <tr>
                <td colSpan="6" className="px-4 py-4 text-center text-gray-500">
                  No billing records found.
                </td>
              </tr>
            )}
            {billingRecords.map((record) => (
              <tr key={record._id} className="border-t">
                <td className="px-4 py-3">{record.title}</td>
                <td className="px-4 py-3">{record.user?.name || "-"}</td>
                <td className="px-4 py-3">Rs. {Number(record.invoice?.amount || 0).toFixed(2)}</td>
                <td className="px-4 py-3">
                  <span
                    className={`px-2 py-1 text-xs rounded ${
                      record.invoice?.status === "Paid"
                        ? "bg-green-100 text-green-700"
                        : "bg-yellow-100 text-yellow-700"
                    }`}
                  >
                    {record.invoice?.status || "Unpaid"}
                  </span>
                </td>
                <td className="px-4 py-3">{record.ticketStatus}</td>
                <td className="px-4 py-3">
                  {record.invoice?.status !== "Paid" ? (
                    <button
                      onClick={() => handleMarkPaid(record._id)}
                      className="bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700"
                    >
                      Mark Paid + Close
                    </button>
                  ) : (
                    <span className="text-gray-500">Completed</span>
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

export default BillingSystem;
