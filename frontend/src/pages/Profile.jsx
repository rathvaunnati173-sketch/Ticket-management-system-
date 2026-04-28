import React, { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import { useAuthStore } from "../store/authStore";
import { useTicketStore } from "../store/ticketStore";
import { useLocation, useNavigate } from "react-router-dom";
import { Mail, MapPin, Phone, Ticket, UserRound } from "lucide-react";
import { ENGINEER_SPECIALIZATIONS } from "../constants/engineerSpecializations";

const formatRole = (role) => {
  if (!role) return "User";
  if (role === "client_user") return "Client User";
  return role.charAt(0).toUpperCase() + role.slice(1);
};

const Profile = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, updateProfile, isLoading } = useAuthStore();
  const { tickets, fetchUserTickets } = useTicketStore();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    honorific: "",
    specialization: "",
  });

  useEffect(() => {
    fetchUserTickets();
  }, [fetchUserTickets]);

  useEffect(() => {
    setFormData({
      name: user?.name || "",
      phone: user?.phone || "",
      honorific: user?.honorific || "",
      specialization: user?.specialization || "",
    });
  }, [user?.name, user?.phone, user?.honorific, user?.specialization]);

  useEffect(() => {
    if (location.state?.edit) {
      setIsEditing(true);
      return;
    }

    if (location.state?.closeEdit) {
      setIsEditing(false);
    }
  }, [location.state]);

  const currentUser = user;
  const normalizedRole = String(currentUser?.role || "").toLowerCase();
  const isEngineer = ["sp_engineer", "engineer"].includes(normalizedRole);
  const latestTicket = tickets?.[0];
  const DEFAULT_LOCATION_LABEL = "Vadodara, Gujarat, India";
  const companyAddress = currentUser?.company?.address;
  const addressParts =
    companyAddress && typeof companyAddress === "object"
      ? [companyAddress.city, companyAddress.state, companyAddress.country]
          .map((value) => String(value || "").trim())
          .filter(Boolean)
      : [];
  const formattedCompanyAddress = addressParts.length ? addressParts.join(", ") : "";
  const locationLabel =
    formattedCompanyAddress ||
    String(currentUser?.location || "").trim() ||
    String(currentUser?.department || "").trim() ||
    DEFAULT_LOCATION_LABEL;

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleCancel = () => {
    setFormData({
      name: currentUser?.name || "",
      phone: currentUser?.phone || "",
      honorific: currentUser?.honorific || "",
      specialization: currentUser?.specialization || "",
    });
    setIsEditing(false);
    navigate("/profile", { replace: true });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const result = await updateProfile(formData);
    if (result?.success) {
      setIsEditing(false);
      navigate("/profile", { replace: true });
    }
  };

  const detailItems = [
    ...(isEngineer
      ? [
          {
            label: "Specialization",
            value: currentUser?.specialization || "Not set",
            icon: UserRound,
          },
        ]
      : [
          {
            label: "Title",
            value: currentUser?.honorific || "Not set",
            icon: UserRound,
          },
        ]),
    {
      label: "Name",
      value: currentUser?.name || "Not available",
      icon: UserRound,
    },
    {
      label: "Email",
      value: currentUser?.email || "Not available",
      icon: Mail,
    },
    {
      label: "Phone",
      value: currentUser?.phone || "Not provided",
      icon: Phone,
    },
    {
      label: "Location",
      value: locationLabel,
      icon: MapPin,
    },
  ];

  return (
    <DashboardLayout pageTitle="Profile">
      <div className="mx-auto mt-4 max-w-xl overflow-hidden rounded-[20px] border border-slate-200 bg-white shadow-[0_12px_30px_rgba(15,35,58,0.08)]">
        <div className="bg-[radial-gradient(circle_at_top,#ffffff,transparent_55%),linear-gradient(180deg,#f8fbff_0%,#eef3f8_100%)] px-5 py-5">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-[#6f90a7] to-[#486980] text-3xl font-bold text-white shadow-lg">
              {currentUser?.name?.charAt(0).toUpperCase() || "U"}
            </div>
            <h3 className="mt-3 text-xl font-bold text-[#1d2b43]">{currentUser?.name || "User"}</h3>
            <p className="mt-1 text-sm text-slate-600">{currentUser?.email || "No email available"}</p>
            <p className="mt-2 rounded-full bg-white/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5f7f95] shadow-sm">
              {formatRole(currentUser?.role)}
            </p>
          </div>

          <div className="mt-6 border-t border-slate-200 pt-4">
            <div className="space-y-1">
              {detailItems.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex items-center gap-3 border-b border-slate-200 px-1 py-2.5 text-[#1d2b43]"
                  >
                    <Icon className="h-4 w-4 text-[#2e6fc4]" />
                    <p className="text-sm leading-relaxed">
                      <span className="font-bold">{item.label}:</span> {item.value}
                    </p>
                  </div>
                );
              })}
              <div className="flex items-center gap-3 border-b border-slate-200 px-1 py-2.5 text-[#1d2b43]">
                <Ticket className="h-4 w-4 text-[#2e6fc4]" />
                <p className="text-sm leading-relaxed">
                  <span className="font-bold">Latest Ticket:</span> {latestTicket?.title || "No ticket created yet"}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex justify-end gap-2">
          {!isEditing ? (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="rounded-lg bg-[#10243a] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0d1d30]"
            >
              Edit Profile
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleCancel}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="profile-form"
                disabled={isLoading}
                className="rounded-lg bg-[#10243a] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0d1d30] disabled:opacity-60"
              >
                Save Changes
              </button>
            </>
          )}
          </div>

          {isEditing && (
            <form
              id="profile-form"
              onSubmit={handleSubmit}
              className="mt-4 grid gap-3 rounded-2xl border border-slate-200 bg-white/80 p-3 sm:grid-cols-2"
            >
              {isEngineer ? (
                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5f7f95]">
                    Specialization
                  </span>
                  <select
                    name="specialization"
                    value={formData.specialization}
                    onChange={handleChange}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#10243a] outline-none transition focus:border-[#5f7f95]"
                  >
                    <option value="">Select</option>
                    {ENGINEER_SPECIALIZATIONS.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5f7f95]">Title</span>
                  <select
                    name="honorific"
                    value={formData.honorific}
                    onChange={handleChange}
                    className="mt-1.5 w-50 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#10243a] outline-none transition focus:border-[#5f7f95]"
                  >
                    <option value="">Select</option>
                    <option value="Mr.">Mr.</option>
                    <option value="Miss.">Miss.</option>
                    <option value="Mrs.">Mrs.</option>
                    <option value="Mx.">Mx.</option>
                  </select>
                </label>
              )}

              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5f7f95]">User Name</span>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="mt-1.5 w-50 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#10243a] outline-none transition focus:border-[#5f7f95]"
                  placeholder="Enter your name"
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5f7f95]">Phone</span>
                <input
                  type="text"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="mt-1.5 w-50 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#10243a] outline-none transition focus:border-[#5f7f95]"
                  placeholder="Enter your phone number"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5f7f95]">Email</span>
                <input
                  type="email"
                  value={currentUser?.email || ""}
                  disabled
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-500 outline-none"
                />
              </label>
            </form>
          )}
        </div>

      </div>
    </DashboardLayout>
  );
};

export default Profile;
