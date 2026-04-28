import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/authStore.js";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";
import toast from "react-hot-toast";

const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;
const PASSWORD_ERROR_MESSAGE =
  "Password must be at least 8 characters and include uppercase, lowercase, number, and special character (@$!%*?&).";

const UserRegister = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [backgroundSrc, setBackgroundSrc] = useState("/hero/slide-3.jpg");

  const { registerUser, isLoading } = useAuthStore();

  useEffect(() => {
    const candidates = [
      "/hero/slide-3.jpg",
      "/hero/slide-3.png",
      "/hero/slide-3.webp",
      "/hero/slide-3.jpeg",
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

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !formData.name.trim() ||
      !formData.email.trim() ||
      !formData.phone.trim() ||
      !formData.password ||
      !formData.confirmPassword
    ) {
      toast.error("Please fill all fields");
      return;
    }

    const phoneRegex = /^[0-9+\-\s()]{7,20}$/;
    if (!phoneRegex.test(formData.phone.trim())) {
      toast.error("Please enter a valid mobile number");
      return;
    }

    if (!PASSWORD_REGEX.test(formData.password)) {
      toast.error(PASSWORD_ERROR_MESSAGE);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    const result = await registerUser(
      formData.name,
      formData.email,
      formData.phone,
      formData.password
    );

    if (result?.success) {
      navigate("/login");
    }
  };

  return (
    <div
      className="min-h-screen w-full bg-cover bg-center bg-no-repeat bg-slate-950 relative flex items-center justify-center py-8"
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
        {/* Register Card */}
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
                  d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
                />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-800">Create Account</h1>
            <p className="text-gray-500 mt-2">Join us and start submitting tickets</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            {/* Full Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Full Name
              </label>
              <input
                type="text"
                name="name"
                required
                value={formData.name}
                onChange={handleChange}
                placeholder="Full Name"
                className="w-93 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#6B8FA3] focus:border-[#6B8FA3] outline-none transition"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <input
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                className="w-93 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#6B8FA3] focus:border-[#6B8FA3] outline-none transition"
              />
            </div>

            {/* Mobile Number */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Mobile Number
              </label>
              <input
                type="tel"
                name="phone"
                required
                value={formData.phone}
                onChange={handleChange}
                placeholder=" +91 5551234567"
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
      name="password"
      required
      autoComplete="new-password"
      value={formData.password}
      onChange={handleChange}
      placeholder="••••••••"
      className="w-87 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#6B8FA3] focus:border-[#6B8FA3] outline-none transition pr-10"
    />

    {formData.password && (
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

           {/* Confirm Password */}
<div>
  <label className="block text-sm font-medium text-gray-700 mb-2">
    Confirm Password
  </label>

  <div className="relative">
    <input
      type={showConfirmPassword ? "text" : "password"}
      name="confirmPassword"
      required
      autoComplete="new-password"
      value={formData.confirmPassword}
      onChange={handleChange}
      placeholder="••••••••"
      className="w-87 px-4 py-3 border border-gray-300 rounded-lg 
      focus:ring-2 focus:ring-[#6B8FA3] focus:border-[#6B8FA3] 
      outline-none transition pr-10"
    />

    {formData.confirmPassword && (
      <span
        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
        className="absolute right-3 top-1/2 -translate-y-1/2 
        cursor-pointer text-gray-500 hover:text-gray-700"
      >
        {showConfirmPassword ? (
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
              {isLoading ? "Creating Account..." : "Create Account"}
            </button>
          </form>

          {/* Footer Links */}
          <div className="mt-6 text-center space-y-3">
            <p className="text-sm text-gray-600">
              Already have an account?{" "}
              <Link
                to="/login"
                className="text-[#6B8FA3] font-semibold hover:text-[#5A7C8E] transition"
              >
                Sign In
              </Link>
            </p>
            <p className="text-sm text-gray-500">
              
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserRegister;
