import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";
import toast from "react-hot-toast";
import bgImage from "../../assets/bg.jpg";

const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;
const PASSWORD_ERROR_MESSAGE =
  "Password must be at least 8 characters and include uppercase, lowercase, number, and special character (@$!%*?&).";

const CompanyRegister = () => {
  const navigate = useNavigate();
  const { registerCompany, isLoading } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    companyName: "",
    adminName: "",
    email: "",
    password: "",
    secretCode: "",
  });

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const { companyName, adminName, email, password, secretCode } = formData;
    if (!companyName || !adminName || !email || !password || !secretCode) {
      toast.error("All fields are required");
      return;
    }

    if (!PASSWORD_REGEX.test(password)) {
      toast.error(PASSWORD_ERROR_MESSAGE);
      return;
    }

    const result = await registerCompany({
      companyName,
      adminName,
      email,
      password,
      secretCode,
    });

    if (result?.success) {
      navigate("/company/login");
    }
  };

  return (
    <div
      className="min-h-screen bg-cover bg-center relative flex items-center justify-center"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      <div className="absolute inset-0 bg-black/50" />

      <Link
        to="/"
        className="absolute top-4 left-4 text-white text-lg font-semibold hover:text-gray-200 no-underline"
      >
        Home
      </Link>

      <div className="relative z-10 w-full max-w-md px-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-gray-800">Company Admin Register</h1>
            <p className="text-gray-500 mt-2">Create company admin account</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="text"
              name="companyName"
              value={formData.companyName}
              onChange={handleChange}
              placeholder="Company Name"
              className="w-full px-4 py-3 border rounded-lg"
              required
            />
            <input
              type="text"
              name="adminName"
              value={formData.adminName}
              onChange={handleChange}
              placeholder="Admin Name"
              className="w-full px-4 py-3 border rounded-lg"
              required
            />
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Admin Email"
              className="w-full px-4 py-3 border rounded-lg"
              required
            />

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Password"
                className="w-full px-4 py-3 border rounded-lg pr-10"
                required
              />
              {formData.password ? (
                <span
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-gray-500"
                >
                  {showPassword ? <AiOutlineEyeInvisible size={20} /> : <AiOutlineEye size={20} />}
                </span>
              ) : null}
            </div>

            <input
              type="text"
              name="secretCode"
              value={formData.secretCode}
              onChange={handleChange}
              placeholder="Secret Code"
              className="w-full px-4 py-3 border rounded-lg"
              required
            />

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#6B8FA3] text-white py-3 rounded-lg font-semibold hover:bg-[#5A7C8E] transition disabled:opacity-50"
            >
              {isLoading ? "Creating..." : "Create Company Admin"}
            </button>
          </form>

          <p className="text-sm text-center mt-5">
            Already have an account?{" "}
            <Link to="/login" className="text-[#6B8FA3] font-semibold">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default CompanyRegister;
