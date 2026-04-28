import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";
import toast from "react-hot-toast";
import api from "../../lib/api.js";
import bgImage from "../../assets/bg.jpg";

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;
const PASSWORD_ERROR_MESSAGE =
  "Password must be at least 8 characters and include uppercase, lowercase, number, and special character (@$!%*?&).";

export default function CompanyAdminSetPassword() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = useMemo(() => String(params.get("token") || "").trim(), [params]);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isValidating, setIsValidating] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const validate = async () => {
      if (!token) {
        if (isMounted) {
          setTokenValid(false);
          setIsValidating(false);
        }
        return;
      }

      try {
        await api.get("/auth/user/company-admin/password-setup/validate", {
          params: { token },
        });
        if (isMounted) setTokenValid(true);
      } catch {
        if (isMounted) setTokenValid(false);
      } finally {
        if (isMounted) setIsValidating(false);
      }
    };

    validate();
    return () => {
      isMounted = false;
    };
  }, [token]);

  const onSubmit = async (e) => {
    e.preventDefault();

    if (!token) {
      toast.error("Missing token");
      return;
    }

    if (!password || !confirmPassword) {
      toast.error("Please fill all fields");
      return;
    }

    if (!PASSWORD_REGEX.test(password)) {
      toast.error(PASSWORD_ERROR_MESSAGE);
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await api.post("/auth/user/company-admin/set-password", {
        token,
        password,
        confirmPassword,
      });
      toast.success(response.data?.message || "Password set successfully");
      navigate("/company/login");
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to set password");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-cover bg-center relative flex items-center justify-center py-8"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      <div className="absolute inset-0 bg-black/50"></div>

      <Link
        to="/"
        className="absolute top-4 left-4 text-white text-lg font-semibold hover:text-gray-200 transition no-underline"
      >
        Home
      </Link>

      <div className="relative z-10 w-full max-w-md px-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8">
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
                  d="M12 15v2m6-6V9a6 6 0 10-12 0v2a4 4 0 00-1 3v3a4 4 0 004 4h6a4 4 0 004-4v-3a4 4 0 00-1-3z"
                />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-800">Set Your Password</h1>
            <p className="text-gray-500 mt-2">Company Admin account setup</p>
          </div>

          {isValidating ? (
            <p className="text-sm text-gray-700 text-center">Validating link...</p>
          ) : !tokenValid ? (
            <div className="text-center space-y-3">
              <p className="text-sm text-red-700">This link is invalid or has expired.</p>
              <p className="text-xs text-gray-600">
                Please contact the Main Admin to resend the invitation.
              </p>
              <Link to="/company/login" className="text-[#6B8FA3] font-semibold no-underline">
                Back to Login
              </Link>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    className="w-87 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#6B8FA3] focus:border-[#6B8FA3] outline-none transition pr-10"
                    required
                  />
                  {password && (
                    <span
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-gray-500 hover:text-gray-700"
                    >
                      {showPassword ? <AiOutlineEyeInvisible size={20} /> : <AiOutlineEye size={20} />}
                    </span>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    className="w-87 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#6B8FA3] focus:border-[#6B8FA3] outline-none transition pr-10"
                    required
                  />
                  {confirmPassword && (
                    <span
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-gray-500 hover:text-gray-700"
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

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-102 bg-[#6B8FA3] text-white py-3 rounded-lg font-semibold hover:bg-[#5A7C8E] transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? "Saving..." : "Set Password"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

