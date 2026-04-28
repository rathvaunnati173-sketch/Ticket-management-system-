import { useEffect } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useBossStore } from "../../store/bossStore";

const Reports = () => {
  const { reportOverview, fetchReportOverview } = useBossStore();

  useEffect(() => {
    fetchReportOverview();
  }, [fetchReportOverview]);

  const tickets = reportOverview?.tickets || {};
  const billing = reportOverview?.billing || {};
  const proofs = reportOverview?.proofs || {};
  const monthlyBilling = reportOverview?.monthlyBilling || [];

  return (
    <DashboardLayout pageTitle="Reports">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow p-4">
          <p className="text-sm text-gray-500">Total Tickets</p>
          <p className="text-2xl font-semibold">{tickets.total || 0}</p>
          <p className="text-xs text-gray-500 mt-1">
            Open {tickets.open || 0}, Closed {tickets.closed || 0}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <p className="text-sm text-gray-500">Billing</p>
          <p className="text-lg font-semibold">
            Paid: Rs. {Number(billing.paidRevenue || 0).toFixed(2)}
          </p>
          <p className="text-sm text-gray-600">
            Pending: Rs. {Number(billing.pendingRevenue || 0).toFixed(2)}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <p className="text-sm text-gray-500">Proof Verification</p>
          <p className="text-lg font-semibold">Verified: {proofs.verified || 0}</p>
          <p className="text-sm text-gray-600">Pending: {proofs.pending || 0}</p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <div className="p-4 border-b">
          <h2 className="text-lg font-semibold">Monthly Paid Billing</h2>
        </div>
        <table className="w-full text-sm text-left border-collapse">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="px-4 py-3 text-xs uppercase">Year</th>
              <th className="px-4 py-3 text-xs uppercase">Month</th>
              <th className="px-4 py-3 text-xs uppercase">Tickets</th>
              <th className="px-4 py-3 text-xs uppercase">Amount</th>
            </tr>
          </thead>
          <tbody>
            {monthlyBilling.length === 0 && (
              <tr>
                <td colSpan="4" className="px-4 py-4 text-center text-gray-500">
                  No paid billing data available.
                </td>
              </tr>
            )}
            {monthlyBilling.map((item, index) => (
              <tr key={`${item?._id?.year}-${item?._id?.month}-${index}`} className="border-t">
                <td className="px-4 py-3">{item?._id?.year}</td>
                <td className="px-4 py-3">{item?._id?.month}</td>
                <td className="px-4 py-3">{item?.count || 0}</td>
                <td className="px-4 py-3">Rs. {Number(item?.amount || 0).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
};

export default Reports;
