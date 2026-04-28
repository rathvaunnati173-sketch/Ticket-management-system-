import { useEffect, useMemo, useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useMainAdminStore } from "../../store/mainAdminStore";

const MainAdminUsers = () => {
  const { allUsers, allUsersPagination, fetchAllUsers, deactivateUser, isLoading } = useMainAdminStore();
  const [page, setPage] = useState(1);
  const limit = 25;

  useEffect(() => {
    fetchAllUsers({ page, limit });
  }, [fetchAllUsers, page]);

  const users = useMemo(() => allUsers || [], [allUsers]);
  const totalPages = allUsersPagination?.pages || 1;
  const canPrev = page > 1;
  const canNext = page < totalPages;

  const formatDate = (value) => (value ? new Date(value).toLocaleDateString() : "-");

  const getCompanyName = (user) => {
    const company = user?.company;
    if (company && typeof company === "object") return company?.name || "-";
    return "-";
  };

  const onDeleteUser = async (user) => {
    const userId = String(user?._id || "");
    const name = user?.name || "this user";
    const email = user?.email || "";

    const ok = window.confirm(
      `Delete (deactivate) ${name}${email ? ` (${email})` : ""}?\n\nThis will disable login for this account.`
    );
    if (!ok) return;

    await deactivateUser(userId);
    await fetchAllUsers({ page, limit });
  };

  return (
    <DashboardLayout pageTitle="All Users (Main Admin)">
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <div className="flex flex-col gap-2 p-4 border-b md:flex-row md:items-center md:justify-between">
          <h3 className="text-lg font-semibold">All Users</h3>
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-3">
            <div className="flex items-center gap-2 text-sm text-gray-600">
            <button
              className="rounded border border-gray-200 px-3 py-1.5 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!canPrev || isLoading}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            >
              Prev
            </button>
            <span>
              Page {page} / {totalPages}
            </span>
            <button
              className="rounded border border-gray-200 px-3 py-1.5 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!canNext || isLoading}
              onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
            >
              Next
            </button>
            </div>
          </div>
        </div>

        <table className="w-full min-w-[980px] text-sm text-left border-collapse">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="px-4 py-3 text-xs uppercase">Name</th>
              <th className="px-4 py-3 text-xs uppercase">Email</th>
              <th className="px-4 py-3 text-xs uppercase">Role</th>
              <th className="px-4 py-3 text-xs uppercase">Portal</th>
              <th className="px-4 py-3 text-xs uppercase">Company</th>
              <th className="px-4 py-3 text-xs uppercase">Active</th>
              <th className="px-4 py-3 text-xs uppercase">Created</th>
              <th className="px-4 py-3 text-xs uppercase">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 && (
              <tr>
                <td colSpan="8" className="px-4 py-6 text-center text-gray-500">
                  No users found.
                </td>
              </tr>
            )}
            {users.map((item) => {
              const id = String(item?._id || "");
              return (
                <tr key={id} className="border-t">
                  <td className="px-4 py-3 text-gray-900">{item?.name || "-"}</td>
                  <td className="px-4 py-3 text-gray-700">{item?.email || "-"}</td>
                  <td className="px-4 py-3 text-gray-700">{item?.role || "-"}</td>
                  <td className="px-4 py-3 text-gray-700">{item?.portal || "-"}</td>
                  <td className="px-4 py-3 text-gray-700">{getCompanyName(item)}</td>
                  <td className="px-4 py-3 text-gray-700">{item?.isActive ? "Yes" : "No"}</td>
                  <td className="px-4 py-3 text-gray-700">{formatDate(item?.createdAt)}</td>
                  <td className="px-4 py-3 text-gray-700">
                    {item?.isActive ? (
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => onDeleteUser(item)}
                        className="rounded border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Delete
                      </button>
                    ) : (
                      <span className="text-xs text-gray-500">—</span>
                    )}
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

export default MainAdminUsers;
