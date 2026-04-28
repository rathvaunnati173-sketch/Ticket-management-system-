import { useMemo, useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useMainAdminStore } from "../../store/mainAdminStore";

const COMPANY_TYPES = [
  "Hardware",
  "Maintenance / Facility Support",
  "Software",
  "General Support",
  "Other",
];

export default function RegisterCompany() {
  const { isLoading, registerCompany, resendCompanyAdminSetupLink, lastRegisteredCompany } =
    useMainAdminStore();

  const [companyName, setCompanyName] = useState("");
  const [companyType, setCompanyType] = useState("Hardware");
  const [companyEmail, setCompanyEmail] = useState("");
  const [companyPhone, setCompanyPhone] = useState("");
  const [companyLogoUrl, setCompanyLogoUrl] = useState("");
  const [companyLogoFile, setCompanyLogoFile] = useState(null);
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");

  const canSubmit = useMemo(() => {
    return (
      companyName.trim() &&
      companyType.trim() &&
      adminName.trim() &&
      adminEmail.trim()
    );
  }, [companyName, companyType, adminName, adminEmail]);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit || isLoading) return;

    const logoUrl = companyLogoUrl.trim();

    if (companyLogoFile) {
      const formData = new FormData();
      formData.append("companyName", companyName.trim());
      formData.append("companyType", companyType.trim());
      if (companyEmail.trim()) formData.append("companyEmail", companyEmail.trim());
      if (companyPhone.trim()) formData.append("companyPhone", companyPhone.trim());
      if (logoUrl) formData.append("companyLogoUrl", logoUrl);
      formData.append("companyAdminName", adminName.trim());
      formData.append("companyAdminEmail", adminEmail.trim());
      formData.append("logo", companyLogoFile);

      await registerCompany(formData);
      return;
    }

    await registerCompany({
      companyName: companyName.trim(),
      companyType: companyType.trim(),
      companyEmail: companyEmail.trim() || undefined,
      companyPhone: companyPhone.trim() || undefined,
      companyLogoUrl: logoUrl || undefined,
      companyAdminName: adminName.trim(),
      companyAdminEmail: adminEmail.trim(),
    });
  };

  const setupLink = lastRegisteredCompany?.setupLink;
  const resendEmail = (adminEmail.trim() || lastRegisteredCompany?.companyAdmin?.email || "").trim();

  return (
    <DashboardLayout pageTitle="Register Company">
      <div className="max-w-2xl bg-white rounded-lg shadow p-6 border border-gray-100">
        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Company Name
            </label>
            <input
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-160 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#6B8FA3] focus:border-[#6B8FA3] outline-none transition"
              placeholder="e.g. Acme Hardware"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Company Type
              </label>
              <select
                value={companyType}
                onChange={(e) => setCompanyType(e.target.value)}
                className="w-80 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#6B8FA3] focus:border-[#6B8FA3] outline-none transition bg-white"
                required
              >
                {COMPANY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Company Phone (Optional)
              </label>
              <input
                value={companyPhone}
                onChange={(e) => setCompanyPhone(e.target.value)}
                className="w-73 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#6B8FA3] focus:border-[#6B8FA3] outline-none transition"
                placeholder="e.g. +1 555 123 4567"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Company Email (Optional)
            </label>
            <input
              value={companyEmail}
              onChange={(e) => setCompanyEmail(e.target.value)}
              className="w-160 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#6B8FA3] focus:border-[#6B8FA3] outline-none transition"
              placeholder="e.g. support@acme.com"
              type="email"
            />
            <p className="text-xs text-gray-500 mt-2">
              If omitted, the system will generate an internal email for the company record.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Company Logo URL (Optional)
              </label>
              <input
                value={companyLogoUrl}
                onChange={(e) => setCompanyLogoUrl(e.target.value)}
                className="w-160 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#6B8FA3] focus:border-[#6B8FA3] outline-none transition"
                placeholder="e.g. https://.../logo.png or /uploads/company-logos/logo.png"
              />
              <p className="text-xs text-gray-500 mt-2">
                You can paste a URL or upload a file below.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Upload Logo (Optional)
              </label>
              <input
                type="file"
                accept="image/*,.svg"
                onChange={(e) => setCompanyLogoFile(e.target.files?.[0] || null)}
                className="w-full"
              />
              <p className="text-xs text-gray-500 mt-2">
                Recommended size: 200×200. Max 5MB.
              </p>
            </div>
          </div>

          <div className="border-t border-gray-100 pt-5">
            <h3 className="text-base font-semibold text-gray-900 mb-4">
              Company Admin Details
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Admin Name
                </label>
                <input
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  className="w-70 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#6B8FA3] focus:border-[#6B8FA3] outline-none transition"
                  placeholder="e.g. Jane Doe"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Admin Email
                </label>
                <input
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-75 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#6B8FA3] focus:border-[#6B8FA3] outline-none transition"
                  placeholder="e.g. admin@acme.com"
                  type="email"
                  required
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={!canSubmit || isLoading}
            className="w-full bg-[#6B8FA3] text-white py-3 rounded-lg font-semibold hover:bg-[#5A7C8E] transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? "Registering..." : "Register Company"}
          </button>
        </form>

        {setupLink ? (
          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-semibold text-amber-900">Password setup link</p>
            <p className="text-xs text-amber-800 mt-1">
              Email failed or SMTP is not configured (non-production). Share this link with the Company Admin:
            </p>
            <div className="mt-3 flex flex-col gap-2">
              <code className="text-xs break-all bg-white border border-amber-200 rounded p-2">
                {setupLink}
              </code>
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(setupLink)}
                className="self-start px-3 py-2 rounded bg-white border border-amber-200 text-sm font-semibold text-amber-900 hover:bg-amber-100 transition"
              >
                Copy link
              </button>
            </div>
          </div>
        ) : null}

        {resendEmail ? (
          <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
            <p className="text-sm font-semibold text-gray-900">Reset / resend setup link</p>
            <p className="text-xs text-gray-600 mt-1">
              If the Company Admin cannot log in, resend a fresh password setup link to:
              <span className="font-semibold"> {resendEmail}</span>
            </p>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => resendCompanyAdminSetupLink(resendEmail)}
              className="mt-3 px-3 py-2 rounded bg-white border border-gray-300 text-sm font-semibold text-gray-900 hover:bg-gray-100 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? "Sending..." : "Resend setup link"}
            </button>
          </div>
        ) : null}
      </div>
    </DashboardLayout>
  );
}
