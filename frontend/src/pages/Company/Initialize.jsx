// src/components/SignupPage.jsx
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";
import bgImage from "../../assets/bg.jpg";
import toast from "react-hot-toast";

export default function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const { userSignup } = useAuthStore();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!name.trim() || !email.trim() || !password || !role) {
      toast.error("Please fill all required fields");
      return;
    }

    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    const result = await userSignup({
      name: name.trim(),
      email: email.trim(),
      password,
      role: role.toLowerCase(),
      specialization: role === "Engineer" ? specialization : undefined,
    });

    if (result.success) {
      setName("");
      setEmail("");
      setPassword("");
      setRole("");
      setSpecialization("");
    }
  };

  return (
    <div
      className="relative min-h-screen bg-cover bg-center flex items-center justify-center p-4"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      <div className="absolute inset-0 bg-black/50"></div>

      <div className="relative z-10 bg-white p-8 rounded-2xl shadow-xl w-full max-w-md">

        {/* Company Icon */}
        <div className="text-center mb-6">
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

          <h2 className="text-2xl font-bold text-gray-800">
            Create an Account
          </h2>

          <p className="text-gray-600">
            Sign up to get started with our ticketing system
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">

          {/* Full Name */}
          <div>
            <label className="block text-sm mb-1">Full Name</label>
            <input
              type="text"
              required
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#6f8fa1]"
            />
          </div>

          {/* Email */}
          <div>
            <label className="block text-sm mb-1">Email Address</label>
            <input
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#6f8fa1]"
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm mb-1">Password</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="********"
                className="w-105 border rounded px-3 py-2 pr-10 focus:outline-none focus:ring-2 focus:ring-[#6f8fa1]"
              />

              {password && (
                <div
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xl text-gray-600 cursor-pointer"
                >
                  {showPassword ? <AiOutlineEyeInvisible /> : <AiOutlineEye />}
                </div>
              )}
            </div>
          </div>

          {/* Role - Only Admin & Engineer */}
          <div>
            <label className="block text-sm mb-1">Role</label>
            <select
              value={role}
              required
              onChange={(e) => setRole(e.target.value)}
              className="w-118 border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#6f8fa1]"
            >
              <option value="" disabled>Select a role</option>
              <option value="Admin">Admin</option>
              <option value="Engineer">Engineer</option>
            </select>
          </div>

          {/* Engineer Specialization */}
          {role === "Engineer" && (
            <div>
              <label className="block text-sm mb-1">Specialization</label>
              <select
                value={specialization}
                required
                onChange={(e) => setSpecialization(e.target.value)}
                className="w-118 border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#6f8fa1]"
              >
                <option value="" disabled>Select specialization</option>
                <option value="General Support">General Support</option>
                <option value="Hardware">Hardware</option>
                <option value="Software">Software</option>
                <option value="Network">Network</option>
                <option value="Database">Database</option>
                <option value="Security">Security</option>
                <option value="Infrastructure">Infrastructure</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            className="w-118 bg-[#6f8fa1] text-white py-2 rounded-lg hover:bg-[#5f7f91] transition"
          >
            Create Account
          </button>
        </form>

        {/* Bottom Sign In Link Same Style */}
        <p className="mt-6 text-center text-gray-600">
          Already initialized?{" "}
          <Link
            to="/sp/login"
            className="text-[#6f8fa1] hover:text-[#5f7f91] font-medium"
          >
            Sign in
          </Link>
        </p>

      </div>
    </div>
  );
}