import { useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../../components/DashboardLayout";
import { useTicketStore } from "../../store/ticketStore";

const BillingPayment = () => {
  const { tickets, fetchUserTickets, isLoading } = useTicketStore();

  useEffect(() => {
    fetchUserTickets();
  }, [fetchUserTickets]);

  const billingTickets = useMemo(
    () =>
      (tickets || []).filter(
        (ticket) =>
          Number(ticket.billingAmount || 0) > 0 ||
          ["Pending", "Paid"].includes(ticket.billingStatus) ||
          ["Submitted", "Verified"].includes(ticket.paymentStatus)
      ),
    [tickets]
  );

  return (
    <DashboardLayout pageTitle="Invoices">
      <div className="rounded-lg bg-white shadow overflow-x-auto">
        <table className="w-full text-sm text-left border-collapse">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="px-4 py-3 text-xs uppercase">Ticket</th>
              <th className="px-4 py-3 text-xs uppercase">Amount</th>
              <th className="px-4 py-3 text-xs uppercase">Billing Status</th>
              <th className="px-4 py-3 text-xs uppercase">Payment Status</th>
              <th className="px-4 py-3 text-xs uppercase">Action</th>
            </tr>
          </thead>
          <tbody>
            {!isLoading && billingTickets.length === 0 && (
              <tr>
                <td colSpan="5" className="px-4 py-4 text-center text-gray-500">
                  No billing records available.
                </td>
              </tr>
            )}

            {billingTickets.map((ticket) => {
              const taxableAmount = Number(ticket.billingAmount || 0);
              const totalPayable = taxableAmount * 1.18;
              return (
              <tr key={ticket._id} className="border-t">
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900">{ticket.title || "-"}</p>
                  <p className="text-xs text-slate-500">Ticket ID: {ticket._id?.slice(-8)}</p>
                </td>
                <td className="px-4 py-3">Rs. {totalPayable.toFixed(2)}</td>
                <td className="px-4 py-3">{ticket.billingStatus || "-"}</td>
                <td className="px-4 py-3">{ticket.paymentStatus || "-"}</td>
                <td className="px-4 py-3">
                  <Link
                    to={`/user/billing-payment/${ticket._id}`}
                    className="bg-[#5F7F95] text-white px-3 py-1.5 rounded hover:bg-[#4F6D83]"
                  >
                    Open Bill
                  </Link>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
};

export default BillingPayment;
