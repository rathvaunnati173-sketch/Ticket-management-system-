import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/authStore.js";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";
import bgImage from "../../assets/bg.jpg";

const CompanyLogin = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const { loginCompany, isLoading } = useAuthStore();

  const handleSubmit = async (e) => {
    e.preventDefault();

    const result = await loginCompany(email, password);

    if (result?.success) {
      // Redirect based on role
      if (
        ["boss", "admin", "Admin", "sp_admin", "sp_manager"].includes(
          result.user?.role
        )
      ) {
        navigate("/admin/dashboard");
      } else {
        navigate("/company/dashboard");
      }
    }
  };

  return (
    <div
      className="min-h-screen bg-cover bg-center relative flex items-center justify-center"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      <div className="absolute inset-0 bg-black/50"></div>

      
        {/* Back to Home */}
        <Link
          to="/"
          className="absolute top-4 left-4 text-white text-lg font-semibold hover:text-gray-200 transition no-underline hover :no-underline"
        >
           Home
        </Link>
        <div className="relative z-10 w-full max-w-md px-4">
        {/* Login Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-[#6B8FA3] rounded-xl flex items-center justify-center mx-auto mb-4">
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
            <h1 className="text-2xl font-bold text-gray-800">Company Portal</h1>
            <p className="text-gray-500 mt-2">Internal access for support staff</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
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
                className="w-93 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#6B8FA3] focus:border-[#6B8FA3] outline-none transition"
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
                  className="w-87 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#6B8FA3] focus:border-[#6B8FA3] outline-none transition pr-10"
                />
                {password && (
                  <span
                   
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showPassword ? (
                      <AiOutlineEyeInvisible size={20} />
                    ) : (
                      <AiOutlineEye size={20} />
                    )}
                  </span>
                )}
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-102 bg-[#6B8FA3] text-white py-3 rounded-lg font-semibold hover:bg-[#5A7C8E] transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          {/* Footer Links */}
          <div className="mt-6 text-center space-y-3">
            <p className="text-sm text-gray-600">
              Don't have an account?{" "}
              <Link
                to="/company/register"
                className="text-[#6B8FA3] font-semibold hover:text-[#5A7C8E] transition"
              >
               Create Account
              </Link>
            </p>
            <p className="text-sm text-gray-500">
              <Link
                to="/user/login"
                className="text-gray-600 hover:text-gray-800 transition"
              >
                ← User Portal Login
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompanyLogin;
