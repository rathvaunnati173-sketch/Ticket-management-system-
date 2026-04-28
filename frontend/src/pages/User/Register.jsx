import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useClientAuthStore } from "../../store/client/authStore";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";
import bgImage from "../../assets/bg.jpg";
import toast from "react-hot-toast";

export default function SignupPage() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const { registerUser, isSigningUp } = useClientAuthStore();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!name.trim() || !email.trim() || !password) {
      toast.error("Please fill all required fields");
      return;
    }

    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    const result = await registerUser({
      name: name.trim(),
      email: email.trim(),
      password,
    });

    if (result?.success) {
      setName("");
      setEmail("");
      setPassword("");
      navigate("/client/login");
    }
  };

  return (
    <div
      className="min-h-screen bg-cover bg-center flex items-center justify-center relative"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      <Link
        to="/"
        className="absolute top-4 left-4 text-white text-lg font-bold no-underline"
      >
        Home
      </Link>

      <div className="bg-white p-8 rounded-xl shadow-lg w-full max-w-md">
        <h2 className="text-2xl font-bold mb-2 text-center">
          Create an Account
        </h2>

        <p className="text-center text-gray-600 mb-6">
          Register now
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">

          {/* Name */}
          <div>
            <label className="block text-sm mb-1">Full Name</label>
            <input
              type="text"
              required
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border rounded px-3 py-2 text-gray-700 focus:outline-none focus:ring"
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
              className="w-full border rounded px-3 py-2 text-gray-700 focus:outline-none focus:ring"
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
                className="w-full border rounded px-3 py-2 pr-10 text-gray-700 focus:outline-none focus:ring"
              />

              {password && (
                <div
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-600 cursor-pointer"
                >
                  {showPassword ? <AiOutlineEyeInvisible /> : <AiOutlineEye />}
                </div>
              )}
            </div>
          </div>

          {/* Submit */}
          <button
            disabled={isSigningUp}
            type="submit"
            className="w-full bg-[#6B8FA3] text-white py-2 rounded hover:bg-[#5A7C8E] transition"
          >
            {isSigningUp ? "Creating..." : "Sign Up"}
          </button>

          <p className="text-sm text-center mt-4">
            Already have an account?{" "}
            <Link to="/client/login" className="text-blue-600 no-underline">
              Sign In
            </Link>
          </p>

        </form>
      </div>
    </div>
  );
}