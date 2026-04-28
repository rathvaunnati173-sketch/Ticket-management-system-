import { useEffect } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useBossStore } from "../../store/bossStore";

const Users = () => {
  const { engineers, isLoading, fetchEngineers, updateEngineerAvailability, deleteEngineer } =
    useBossStore();

  useEffect(() => {
    fetchEngineers();
  }, [fetchEngineers]);

  return (
    <DashboardLayout pageTitle="Engineers">
      <div className="overflow-x-auto bg-white shadow rounded-lg">
        <table className="w-full table-auto text-sm text-left border-collapse">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="px-4 py-4 text-xs tracking-wider uppercase">Name</th>
              <th className="px-4 py-4 text-xs tracking-wider uppercase">Email</th>
              <th className="px-4 py-4 text-xs tracking-wider uppercase">Specialization</th>
              <th className="px-4 py-4 text-xs tracking-wider uppercase">Availability</th>
              <th className="px-4 py-4 text-xs tracking-wider uppercase">Actions</th>
            </tr>
          </thead>
          <tbody>
            {engineers.length === 0 && !isLoading && (
              <tr>
                <td colSpan="5" className="text-center text-gray-500 py-4 font-semibold">
                  No engineers found.
                </td>
              </tr>
            )}

            {engineers.map((engineer) => {
              const isAvailable =
                engineer?.stats?.isAvailable ??
                engineer?.engineerStats?.isAvailable ??
                false;

              return (
                <tr key={engineer._id} className="border-t border-gray-300 hover:bg-gray-50">
                  <td className="px-4 text-blue-600 py-3">{engineer.name}</td>
                  <td className="px-4 py-3">{engineer.email}</td>
                  <td className="px-4 py-3">{engineer.specialization || "-"}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-1 rounded text-xs ${
                        isAvailable
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {isAvailable ? "Available" : "Unavailable"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        onClick={() => updateEngineerAvailability(engineer._id)}
                        className="bg-[#4e7c90] text-white px-3 py-1 rounded hover:bg-[#3f6677]"
                      >
                        Toggle Availability
                      </button>
                      <button
                        onClick={() => {
                          const ok = window.confirm(
                            `Delete engineer ${engineer.name}? This will remove them from the engineer list.`
                          );
                          if (!ok) return;
                          deleteEngineer(engineer._id);
                        }}
                        className="bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}

            {isLoading && (
              <tr>
                <td colSpan="5" className="text-center py-4">
                  Loading...
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
};

export default Users;
