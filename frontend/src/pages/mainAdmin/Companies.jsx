import { useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../../components/DashboardLayout";
import { useMainAdminStore } from "../../store/mainAdminStore";
import placeholderLogo from "../../assets/sdm-logo.svg";

const MainAdminCompanies = () => {
  const { companies, fetchCompanies, deactivateCompany, updateCompanyLogo, isLoading } = useMainAdminStore();

  useEffect(() => {
    fetchCompanies();
  }, [fetchCompanies]);

  const companyList = useMemo(() => companies || [], [companies]);
  const formatDate = (value) => (value ? new Date(value).toLocaleDateString() : "-");

  const onDeactivate = async (company) => {
    const companyId = String(company?._id || "");
    const name = company?.name || "this company";

    const ok = window.confirm(
      `Deactivate "${name}"?\n\nThis will hide it from the Main Admin Companies list. Choose OK to continue.`
    );
    if (!ok) return;

    await deactivateCompany(companyId, { cascade: false });
    await fetchCompanies();
  };

  const onUpdateLogo = async (company, file) => {
    if (!file) return;

    const companyId = String(company?._id || "");
    if (!companyId) return;

    await updateCompanyLogo(companyId, file);
    await fetchCompanies();
  };

  return (
    <DashboardLayout pageTitle="Companies (Main Admin)">
      <div className="mb-4 flex flex-col gap-2 md:flex-row md:items-center md:justify-end">
        <Link
          to="/main-admin/companies/register"
          className="rounded bg-[#5F7F95] px-4 py-2 text-sm font-semibold text-white no-underline hover:bg-[#4F6D83]"
        >
          Register Company
        </Link>
      </div>

      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <div className="p-4 border-b">
          <h3 className="text-lg font-semibold">All Companies</h3>
        </div>
        <table className="w-full min-w-[920px] text-sm text-left border-collapse">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="px-4 py-3 text-xs uppercase">Logo</th>
              <th className="px-4 py-3 text-xs uppercase">Company Name</th>
              <th className="px-4 py-3 text-xs uppercase">Type</th>
              <th className="px-4 py-3 text-xs uppercase">Email</th>
              <th className="px-4 py-3 text-xs uppercase">Phone</th>
              <th className="px-4 py-3 text-xs uppercase">Status</th>
              <th className="px-4 py-3 text-xs uppercase">Created</th>
              <th className="px-4 py-3 text-xs uppercase">Actions</th>
            </tr>
          </thead>
          <tbody>
            {(!isLoading && companyList.length === 0) && (
              <tr>
                <td colSpan="8" className="px-4 py-6 text-center text-gray-500">
                  No companies found.
                </td>
              </tr>
            )}
            {companyList.map((company) => (
              <tr key={String(company?._id || "")} className="border-t">
                <td className="px-4 py-3">
                  <img
                    src={String(company?.logo || "").trim() || placeholderLogo}
                    alt="Logo"
                    className="h-12 w-12 rounded-lg object-contain bg-white/70 ring-1 ring-gray-200"
                    loading="lazy"
                  />
                </td>
                <td className="px-4 py-3 text-gray-900">
                  <Link
                    to={`/main-admin/engineer-resolution/${String(company?._id || "")}`}
                    className="text-blue-600 hover:underline"
                  >
                    {company?.name || "-"}
                  </Link>
                </td>
                <td className="px-4 py-3 text-gray-700">{company?.companyType || "-"}</td>
                <td className="px-4 py-3 text-gray-700">{company?.email || "-"}</td>
                <td className="px-4 py-3 text-gray-700">{company?.phone || "-"}</td>
                <td className="px-4 py-3 text-gray-700">{company?.isActive ? "Active" : "Inactive"}</td>
                <td className="px-4 py-3 text-gray-700">{formatDate(company?.createdAt)}</td>
                <td className="px-4 py-3 text-gray-700">
                  <label className="mr-2 inline-flex cursor-pointer items-center rounded border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-900 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50">
                    <input
                      type="file"
                      accept="image/*,.svg"
                      className="hidden"
                      disabled={isLoading}
                      onChange={(e) => onUpdateLogo(company, e.target.files?.[0])}
                    />
                    Update Logo
                  </label>
                  {company?.isActive ? (
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => onDeactivate(company)}
                      className="rounded border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-900 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Deactivate
                    </button>
                  ) : (
                    <span className="text-xs text-gray-500">—</span>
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

export default MainAdminCompanies;
