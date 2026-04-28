import { useMemo, useState } from "react";
import DashboardLayout from "../../components/DashboardLayout";
import { useBossStore } from "../../store/bossStore";
import { useAuthStore } from "../../store/authStore";

const DEFAULT_SPECIALIZATIONS = [
  "General Support",
  "Hardware",
  "Software",
  "Network",
  "Database",
  "Security",
  "Infrastructure",
];

const HARDWARE_TECH_SUPPORT_SPECIALIZATIONS = [
  "Desktop Hardware",
  "Laptop Repair",
  "Printer / Scanner",
  "Peripheral Device",
  "Hardware Installation",
];

const SMART_FACILITY_SUPPORT_SPECIALIZATIONS = [
  "Electrical",
  "HVAC",
  "Plumbing",
  "Electrical Maintenance Technician",
  "AC / HVAC Technician",
  "Plumbing Technician",
  "Carpenter / Door Maintenance Technician",
  "Facility Maintenance Technician",
];

const CreateEngineer = () => {
  const { createEngineer, isLoading } = useBossStore();
  const { user } = useAuthStore();
  const [createdInvite, setCreatedInvite] = useState(null);

  const specializationOptions = useMemo(() => {
    const companyType = String(user?.company?.companyType || "").trim();
    if (companyType === "Maintenance / Facility Support") {
      return SMART_FACILITY_SUPPORT_SPECIALIZATIONS;
    }
    if (companyType === "Hardware") {
      return HARDWARE_TECH_SUPPORT_SPECIALIZATIONS;
    }
    return DEFAULT_SPECIALIZATIONS;
  }, [user?.company?.companyType]);

  const defaultSpecialization = specializationOptions[0] || "";
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    specialization: defaultSpecialization,
  });

  const specializationValue = specializationOptions.includes(form.specialization)
    ? form.specialization
    : defaultSpecialization;

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
      specialization: specializationValue,
    };

    const result = await createEngineer(payload);
    if (result?.engineer?.email) {
      setCreatedInvite({
        email: payload.email,
        setupLink: result?.setupLink,
        emailError: result?.emailError,
      });
      setForm({
        name: "",
        email: "",
        phone: "",
        specialization: defaultSpecialization,
      });
    }
  };

  return (
    <DashboardLayout pageTitle="Create Engineer">
      <div className="max-w-2xl bg-white rounded-xl shadow p-6 border border-gray-100">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Engineer Registration</h2>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Engineer Name</label>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={onChange}
              className="w-162 border rounded-lg px-3 py-2"
              placeholder="Engineer full name"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Engineer Email</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={onChange}
              className="w-162 border rounded-lg px-3 py-2"
              placeholder="engineer@gmail.com"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
            <input
              type="tel"
              name="phone"
              value={form.phone}
              onChange={onChange}
              className="w-162 border rounded-lg px-3 py-2"
              placeholder="e.g. +91 9876543210"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Specialization</label>
            <select
              name="specialization"
              value={specializationValue}
              onChange={onChange}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white outline-none transition focus:ring-2 focus:ring-[#6B8FA3] focus:border-[#6B8FA3]"
              required
            >
              {specializationOptions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="bg-[#4e7c90] text-white px-4 py-2 rounded-lg font-semibold hover:bg-[#3f6677] disabled:opacity-60"
          >
            {isLoading ? "Creating..." : "Create Engineer"}
          </button>
        </form>

        {createdInvite && (
          <div className="mt-6 rounded-lg border border-green-200 bg-green-50 p-4">
            <h3 className="text-sm font-semibold text-green-800 mb-2">Engineer Invited</h3>
            <p className="text-sm text-green-900">
              Email: <span className="font-semibold">{createdInvite.email}</span>
            </p>
            {createdInvite.setupLink ? (
              <p className="text-xs text-green-700 mt-2">
                Email could not be sent. Use the setup link below (or configure SMTP).
              </p>
            ) : (
              <p className="text-xs text-green-700 mt-2">
                Password setup email has been sent to the engineer.
              </p>
            )}
            {createdInvite.setupLink && (
              <p className="text-xs text-green-800 mt-2 break-all">
                Setup Link (email not sent):{" "}
                <a className="underline text-green-900" href={createdInvite.setupLink}>
                  {createdInvite.setupLink}
                </a>
              </p>
            )}
            {createdInvite.emailError?.message && (
              <p className="text-xs text-red-700 mt-2">
                Email error: {createdInvite.emailError.message}
              </p>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default CreateEngineer;
