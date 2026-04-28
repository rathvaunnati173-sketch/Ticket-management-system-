import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/authStore.js";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";

const UserLogin = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [backgroundSrc, setBackgroundSrc] = useState("/hero/slide-2.jpg");

  const { loginUser, isLoading } = useAuthStore();

  useEffect(() => {
    const candidates = [
      "/hero/slide-2.jpg",
      "/hero/slide-2.png",
      "/hero/slide-2.webp",
      "/hero/slide-2.jpeg",
    ];

    let isMounted = true;
    const tryNext = (index) => {
      if (index >= candidates.length) return;
      const img = new Image();
      img.onload = () => {
        if (isMounted) setBackgroundSrc(candidates[index]);
      };
      img.onerror = () => tryNext(index + 1);
      img.src = candidates[index];
    };

    tryNext(0);

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const result = await loginUser(email, password);

    if (result?.success) {
      const role = result?.user?.role;
      if (role === "mainAdmin") {
        navigate("/main-admin/dashboard");
      } else if (role === "companyAdmin") {
        navigate("/company/dashboard");
      } else if (["boss", "admin", "Admin", "sp_admin", "sp_manager"].includes(role)) {
        navigate("/admin/dashboard");
      } else if (["engineer", "Engineer", "sp_engineer"].includes(role)) {
        navigate("/engineer/dashboard");
      } else {
        navigate("/user/dashboard");
      }
    }
  };

  return (
    <div
      className="min-h-screen w-full bg-cover bg-center bg-no-repeat bg-slate-950 relative flex items-center justify-center"
      style={{ backgroundImage: `url(${backgroundSrc})` }}
    >
      <div className="absolute inset-0 bg-black/50" aria-hidden="true"></div>

      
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
            <div className="w-16 h-16 bg-[#6B8FA3] rounded-full flex items-center justify-center mx-auto mb-4">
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
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-800">Login</h1>
            <p className="text-gray-500 mt-2"></p>
          </div>

          {/* Form */}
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
                placeholder="you@example.com"
                className="w-93 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#6B8FA3] focus:border-[#6B8FA3] outline-none transition"
              />
            </div>

          <div>
  <label className="block text-sm font-medium text-gray-700 mb-2">
    Password
  </label>

  {/* 🔥 relative only for input wrapper */}
  <div className="relative">
    <input
      type={showPassword ? "text" : "password"}
      value={password}
      onChange={(e) => setPassword(e.target.value)}
      placeholder="Enter Password"
      className="w-86 px-4 py-3 border border-gray-300 rounded-lg pr-12
      focus:ring-2 focus:ring-[#6B8FA3] focus:border-[#6B8FA3] outline-none"
    />

    {password.length > 0 && (
      <span
        onClick={() => setShowPassword(!showPassword)}
        className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-gray-500 hover:text-gray-700"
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
                to="/register"
                className="text-[#6B8FA3] font-semibold hover:text-[#5A7C8E] transition"
              >
                Sign Up
              </Link>
          
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserLogin;
