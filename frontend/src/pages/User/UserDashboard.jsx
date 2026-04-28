import { useEffect, useState } from "react";
import { useAuthStore } from "../../store/authStore";
import { useTicketStore } from "../../store/ticketStore";
import DashboardLayout from "../../components/DashboardLayout";
import { Card, CardContent } from "../../components/ui/Card";

const UserDashboard = () => {
  const { user } = useAuthStore();
  const { fetchMyStatistics, fetchUserTickets } = useTicketStore();

  const [stats, setStats] = useState({
    total: 0,
    inProgress: 0,
    pending: 0,
    closed: 0,
  });

  useEffect(() => {
    const loadDashboardData = async () => {
      const statistics = await fetchMyStatistics();
      await fetchUserTickets();
      setStats({
        total: statistics?.total || 0,
        inProgress: statistics?.inProgress || 0,
        pending: statistics?.open || 0,
        closed: statistics?.closed || 0,
      });
    };

    loadDashboardData();
  }, [fetchMyStatistics, fetchUserTickets]);

  const chartData = [
    { label: "Created", value: stats.total, tone: "bg-[#6B8FA3]" },
    { label: "Open", value: stats.pending, tone: "bg-[#7a9caf]" },
    { label: "In Progress", value: stats.inProgress, tone: "bg-[#5f7f95]" },
    { label: "Closed", value: stats.closed, tone: "bg-[#4f6d83]" },
  ];

  const maxChartValue = Math.max(...chartData.map((item) => item.value), 1);
  const yAxisValues = Array.from({ length: maxChartValue + 1 }, (_, index) => maxChartValue - index);

  return (
    <DashboardLayout pageTitle={`Welcome ${user?.name || "User"}`}>
      <div className="max-w-5xl mx-auto pt-10 px-4">
        <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="rounded-2xl bg-[#6B8FA3] p-5 text-white shadow-lg">
            <p className="text-sm font-semibold uppercase tracking-wide text-white/80">Tickets</p>
            <p className="mt-3 text-3xl font-bold">{stats.total}</p>
          </div>
          <div className="rounded-2xl bg-[#5f7f95] p-5 text-white shadow-lg">
            <p className="text-sm font-semibold uppercase tracking-wide text-white/80">In Process</p>
            <p className="mt-3 text-3xl font-bold">{stats.inProgress}</p>
          </div>
          <div className="rounded-2xl bg-[#4f6d83] p-5 text-white shadow-lg">
            <p className="text-sm font-semibold uppercase tracking-wide text-white/80">Closed</p>
            <p className="mt-3 text-3xl font-bold">{stats.closed}</p>
          </div>
          <div className="rounded-2xl bg-[#7a9caf] p-5 text-white shadow-lg">
            <p className="text-sm font-semibold uppercase tracking-wide text-white/80">Open</p>
            <p className="mt-3 text-3xl font-bold">{stats.pending}</p>
          </div>
        </div>

        <div className="flex justify-center">
          <Card className="w-full max-w-3xl overflow-hidden border border-[#d7e2ea] shadow-[0_18px_40px_rgba(62,91,114,0.14)]">
            <CardContent className="p-0">
              <div className="rounded-3xl bg-gradient-to-br from-[#f7fafc] via-[#eef4f8] to-[#e3ecf2] p-5">
                <div className="mb-5 flex items-end justify-between border-b border-[#d5e0e8] pb-4">
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[#5f7f95]">
                      Ticket Overview
                    </p>
                    <h2 className="mt-2 text-xl font-bold text-[#163047]">Ticket Status Graph</h2>
                    <p className="mt-2 text-sm text-[#587186]">
                      Current distribution of your support tickets.
                    </p>
                  </div>
                  <div className="w-fit min-w-[74px] rounded-md bg-white/80 px-2 py-1 text-right shadow-sm ring-1 ring-[#d9e3eb]">
                    <p className="text-[8px] font-semibold uppercase tracking-[0.12em] text-[#6b8799]">
                      Total Created
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-[#163047]">{stats.total}</p>
                  </div>
                </div>

                <div className="rounded-[24px] bg-white/92 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_10px_25px_rgba(95,127,149,0.10)] ring-1 ring-[#d9e3eb]">
                  <div className="rounded-2xl bg-[#f8fbfd] px-4 py-4">
                    <div className="mx-auto max-w-2xl">
                      <div className="mb-3 text-center">
                        <p className="text-lg font-bold text-[#163047]">Ticket Status</p>
                      </div>

                      <div className="flex gap-3">
                        <div className="flex w-10 flex-col justify-between pb-8 text-right text-sm font-semibold text-[#4f6d83]">
                          {yAxisValues.map((axisValue) => (
                            <span key={axisValue}>{axisValue}</span>
                          ))}
                        </div>

                        <div className="relative flex-1 border-l-2 border-b-2 border-[#5f7f95]">
                          <div className="pointer-events-none absolute inset-0 bottom-8 flex flex-col justify-between">
                            {yAxisValues.slice(0, -1).map((axisValue) => (
                              <div key={axisValue} className="border-t border-[#c7d5df]" />
                            ))}
                          </div>

                          <div className="relative flex h-64 items-end justify-around gap-4 px-4 pb-8">
                            {chartData.map((item) => (
                              <div
                                key={item.label}
                                className="flex h-full w-full max-w-28 flex-col items-center justify-end"
                              >
                                <span className="mb-2 text-lg font-bold text-[#163047]">{item.value}</span>
                                <div
                                  className={`${item.tone} w-full max-w-20 rounded-t-md shadow-[0_10px_20px_rgba(79,109,131,0.18)]`}
                                  style={{
                                    height: `${Math.max((item.value / maxChartValue) * 100, item.value > 0 ? 22 : 8)}%`,
                                  }}
                                />
                              </div>
                            ))}
                          </div>

                          <div className="grid grid-cols-4 gap-4 px-4 text-center text-sm font-semibold text-[#163047]">
                            {chartData.map((item) => (
                              <span key={item.label}>{item.label}</span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default UserDashboard;
