import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useClientAuthStore } from "../../store/client/authStore";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";
import bgImage from "../../assets/bg.jpg";

export default function LoginPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const { login, isLoggingIn } = useClientAuthStore();

  const handleSubmit = async (e) => {
    e.preventDefault();

    const res = await login({ email, password });

    if (res?.success) {
      navigate("/client/dashboard");
    }
  };

  return (
    <div
      className="min-h-screen bg-cover bg-center relative"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      <div className="absolute inset-0 bg-black/50"></div>

      <div className="relative z-10 min-h-screen flex items-center justify-center">
        <Link
          to="/"
          className="absolute top-4 left-4 text-white text-lg font-bold no-underline"
        >
          Home
        </Link>

        <div className="bg-white p-8 rounded-xl shadow-lg w-full max-w-md">
          <h2 className="text-2xl font-bold mb-6 text-center">Login</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label className="block text-sm mb-1">Email Address</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-105 border rounded px-3 py-2 focus:outline-none focus:ring focus:ring-[#6B8FA3]"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm mb-1">Password</label>
              <div className="relative">
                <input
                  required
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-98 border rounded px-3 py-2 pr-10 focus:outline-none focus:ring focus:ring-[#6B8FA3]"
                />

                {password && (
                  <div
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                  >
                    {showPassword ? (
                      <AiOutlineEyeInvisible size={20} />
                    ) : (
                      <AiOutlineEye size={20} />
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Login Button */}
            <button
              disabled={isLoggingIn}
              type="submit"
              className="w-112 bg-[#6B8FA3] text-white py-2 rounded hover:bg-[#5F7F95] transition"
            >
              {isLoggingIn ? "Logging..." : "Login"}
            </button>

            <p className="text-sm text-center mt-4">
              Don't have an account?{" "}
              <Link to="/client/register" className="text-blue-600 no-underline">
                Sign Up
              </Link>
            </p>

          </form>
        </div>
      </div>
    </div>
  );
}