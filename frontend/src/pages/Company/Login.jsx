import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSPAuthStore } from "../../store/sp/authStore";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";
import bgImage from "../../assets/bg.jpg";
import toast from "react-hot-toast";

export default function SPLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState(""); // ✅ Added Role
  const [showPassword, setShowPassword] = useState(false);

  const { login, isLoggingIn } = useSPAuthStore();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email.trim() || !password || !role) {
      toast.error("Please enter email, password and role");
      return;
    }

    const result = await login({
      email: email.trim(),
      password,
      role: role.toLowerCase(),
    });

    if (result.success) {
      // ✅ Role Based Redirect
      if (role === "Admin") {
        navigate("/sp/admin-dashboard");
      } else if (role === "Engineer") {
        navigate("/sp/dashboard");
      }
    }
  };

  return (
    <div
      className="min-h-screen bg-cover bg-center flex items-center justify-center p-4"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      <div className="absolute inset-0 bg-black/50"></div>

      <div className="relative z-10 bg-white rounded-2xl shadow-xl w-full max-w-md p-8">

        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-[#6f8fa1] rounded-xl flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
              />
            </svg>
          </div>

          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            Company Portal
          </h1>
          <p className="text-gray-600">
            Internal access for support staff and administrators
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#6f8fa1] outline-none"
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#6f8fa1] outline-none"
              />

              {password && (
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
                >
                  {showPassword ? (
                    <AiOutlineEyeInvisible size={20} />
                  ) : (
                    <AiOutlineEye size={20} />
                  )}
                </button>
              )}
            </div>
          </div>

          {/* ✅ Role Dropdown */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Role
            </label>
            <select
              required
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#6f8fa1] outline-none"
            >
              <option value="" disabled>Select Role</option>
              <option value="Admin">Admin</option>
              <option value="Engineer">Engineer</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={isLoggingIn}
            className="w-full bg-[#6f8fa1] text-white py-3 rounded-lg font-medium hover:bg-[#5f7f91] transition disabled:opacity-50"
          >
            {isLoggingIn ? "Loggning in..." : "Login"}
          </button>
        </form>

        <div className="mt-6 text-center space-y-2">
          <p className="text-sm text-gray-500">
            <Link
              to="/client/login"
              className="text-gray-600 hover:text-gray-800"
            >
              ← User Portal Login
            </Link>
          </p>
          <p className="text-sm text-gray-500">
            <Link
              to="/sp/initialize"
              className="text-[#6f8fa1] hover:text-[#5f7f91]"
            >
              Create Account now
            </Link>
          </p>
        </div>

      </div>
    </div>
  );
}