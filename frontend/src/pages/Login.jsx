import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "../auth/useAuth";
import { useToast } from "../components/toast/usetoast";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

const submit = async (e) => {
  e.preventDefault();
  if (loading) return;

  setErr("");
  setLoading(true);

  try {
    const result = await login(email.trim(), password);
    console.log(result);

    // 🔐 2FA FLOW
    if (result.status === "2FA") {
      sessionStorage.setItem("two_fa_token", result.token);
      showToast("2FA verification required. Check your email.", "info");
      navigate("/verify-otp", { replace: true });
      return; // ⛔ STOP HERE
    }

    // ✅ NORMAL LOGIN
    showToast("Login successful!", "success");
    navigate("/", { replace: true });
  } catch (err) {
    if (
      err.response?.status === 403 &&
      err.response?.data?.error === "password_reset_required"
    ) {
      showToast("You must reset your password before logging in.", "error");
      setErr("You must reset your password before logging in.");
    } else {
      showToast("Invalid email or password", "error");
      setErr("Invalid email or password");
    }
  } finally {
    setLoading(false);
  }
};


  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-4 sm:py-6">
      <div className="w-full max-w-md bg-white rounded-lg shadow-lg p-6 sm:p-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-center mb-6">Sign In</h1>

        {err && (
          <div className="mb-4 text-xs sm:text-sm text-red-600 bg-red-50 border border-red-200 px-4 py-3 rounded-lg">
            {err}
          </div>
        )}

        <form onSubmit={submit} className="space-y-4 sm:space-y-5">
          <input
            type="email"
            placeholder="Email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-2.5 sm:py-3 border border-slate-300 rounded-lg text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />

          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 sm:py-3 pr-12 border border-slate-300 rounded-lg text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />

            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 transition"
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>

          <button
            disabled={loading}
            className="w-full py-2.5 sm:py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm sm:text-base font-semibold rounded-lg disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link to="/forgot-password" className="text-blue-600 hover:text-blue-700 hover:underline text-sm sm:text-base transition">
            Forgot Password?
          </Link>
        </div>
      </div>
    </div>
  );
}
