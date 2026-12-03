
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  UserRound,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";

import { loginUser } from "../api/loginApi";
import { useAuth } from "../context/AuthContext";

function Login() {
  const navigate = useNavigate();

  const { checkAuth } = useAuth();

  const [showPassword, setShowPassword] = useState(false);

  // Form states
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  // Login status
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const result = await loginUser({
        username,
        password,
      });

      if (result.status) {

        // Update React authentication state
        await checkAuth();

        // Navigate to Dashboard
        navigate("/dashboard", { replace: true });

      } else {
        setError(result.message || "Login failed.");
      }

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to connect to the server. Please try again."
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fafaf6] text-gray-800">

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-10">

        {/* Login Card */}
        <div className="w-full max-w-lg bg-white border border-gray-200 rounded-2xl shadow-xl p-6 sm:p-9">

          {/* Heading */}
          <div className="text-center mb-7">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#105443]">
              Admin Login
            </h2>
            <p className="text-gray-500 mt-1 text-sm sm:text-base">
              Enter your credentials to access your online portal
            </p>
          </div>

          <form onSubmit={handleLogin}>

            {/* Username */}
            <div className="mb-5">
              <label className="block font-semibold mb-2">
                Username
              </label>

              <div className="flex items-center border border-gray-300 rounded-xl px-4 h-12 sm:h-[50px] focus-within:border-[#105443] transition-colors">
                <UserRound
                  size={19}
                  className="text-gray-500 mr-3 shrink-0"
                />

                <input
                  type="text"
                  placeholder="Enter your Username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full outline-none bg-transparent text-sm sm:text-base"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div className="mb-5">
              <div className="flex justify-between items-center mb-2">
                <label className="font-semibold">
                  Password
                </label>

                <a
                  href="#"
                  onClick={(e) => e.preventDefault()}
                  className="text-sm text-[#b89635] hover:underline"
                >
                  Forgot Password?
                </a>
              </div>

              <div className="flex items-center border border-gray-300 rounded-xl px-4 h-12 sm:h-[50px] focus-within:border-[#105443] transition-colors">
                <LockKeyhole
                  size={19}
                  className="text-gray-500 mr-3 shrink-0"
                />

                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full outline-none bg-transparent text-sm sm:text-base"
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="ml-2 text-gray-500 hover:text-[#105443] transition-colors shrink-0"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center gap-2 mb-7">
              <input
                type="checkbox"
                id="rememberMe"
                className="w-4 h-4 accent-[#105443]"
              />

              <label htmlFor="rememberMe" className="text-sm sm:text-base">
                Remember Me
              </label>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-5 p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">
                {error}
              </div>
            )}

            {/* Login Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 sm:h-[50px] rounded-xl bg-[#07523f] hover:bg-[#063f31] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-lg transition-colors flex items-center justify-center gap-2"
            >
              {loading ? "Signing In..." : "Sign In to Portal"}

              {!loading && <ArrowRight size={20} />}
            </button>

          </form>

          {/* Help Links */}
          <div className="border-t border-gray-200 mt-7 pt-5 text-center text-sm text-gray-500">
            Need assistance?{" "}

            <a
              href="https://comjoyinfo.co.in"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#105443] hover:underline"
            >
              Contact IT Support
            </a>
          </div>

        </div>
      </main>
    </div>
  );
}

export default Login;
