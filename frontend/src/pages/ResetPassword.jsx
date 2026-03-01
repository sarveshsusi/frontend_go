import { useState, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, Lock, Check, X } from "lucide-react";
import api from "../api/axios";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token");

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  /* ======================
     PASSWORD STRENGTH LOGIC
  ====================== */

  const rules = useMemo(() => {
    return {
      length: password.length >= 8,
      upper: /[A-Z]/.test(password),
      lower: /[a-z]/.test(password),
      number: /\d/.test(password),
      special: /[^A-Za-z0-9]/.test(password),
    };
  }, [password]);

  const score = Object.values(rules).filter(Boolean).length;

  const strengthLabel =
    score <= 2 ? "Weak" : score === 3 ? "Medium" : score === 4 ? "Good" : "Strong";

  const strengthColor =
    score <= 2
      ? "bg-red-500"
      : score === 3
      ? "bg-yellow-500"
      : score === 4
      ? "bg-blue-500"
      : "bg-green-500";

  const isStrongEnough = score === 5;

  /* ======================
     BLOCK INVALID TOKEN
  ====================== */

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="animate-fade-in rounded-xl bg-white p-6 shadow text-red-600">
          Invalid or expired reset link
        </div>
      </div>
    );
  }

  /* ======================
     SUBMIT
  ====================== */

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (!isStrongEnough) {
      setError("Password is not strong enough");
      return;
    }

    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }

    try {
      setLoading(true);
      await api.post("/auth/reset-password", {
        token,
        new_password: password,
      });
      navigate("/login", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.error || "Reset link is invalid or expired"
      );
    } finally {
      setLoading(false);
    }
  };

  /* ======================
     UI
  ====================== */

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-slate-100 px-4">
      <div className="w-full max-w-md animate-slide-up rounded-2xl bg-white shadow-xl p-6 sm:p-8">
        {/* HEADER */}
        <div className="flex flex-col items-center mb-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-white">
            <Lock size={20} />
          </div>
          <h1 className="mt-4 text-xl font-semibold text-slate-900">
            Set new password
          </h1>
          <p className="text-sm text-slate-500 text-center">
            Choose a strong password to secure your account
          </p>
        </div>

        {/* FORM */}
        <form onSubmit={submit} className="space-y-4">
          {/* PASSWORD */}
          <div>
            <label className="block text-sm font-medium text-slate-700">
              New password
            </label>
            <div className="relative">
              <input
                type={show ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border px-4 py-3 pr-10
                           focus:ring-2 focus:ring-blue-500 focus:outline-none"
                placeholder="••••••••"
                required
              />
              <button
                type="button"
                onClick={() => setShow(!show)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {/* STRENGTH BAR */}
            <div className="mt-2">
              <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${strengthColor}`}
                  style={{ width: `${(score / 5) * 100}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Strength: <span className="font-medium">{strengthLabel}</span>
              </p>
            </div>

            {/* RULES */}
            <ul className="mt-2 space-y-1 text-xs">
              {Object.entries(rules).map(([key, ok]) => (
                <li
                  key={key}
                  className={`flex items-center gap-1 ${
                    ok ? "text-green-600" : "text-slate-400"
                  }`}
                >
                  {ok ? <Check size={12} /> : <X size={12} />}
                  {key === "length" && "At least 8 characters"}
                  {key === "upper" && "One uppercase letter"}
                  {key === "lower" && "One lowercase letter"}
                  {key === "number" && "One number"}
                  {key === "special" && "One special character"}
                </li>
              ))}
            </ul>
          </div>

          {/* CONFIRM */}
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Confirm password
            </label>
            <input
              type={show ? "text" : "password"}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="mt-1 w-full rounded-xl border px-4 py-3
                         focus:ring-2 focus:ring-blue-500 focus:outline-none"
              placeholder="••••••••"
              required
            />
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 animate-fade-in">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !isStrongEnough}
            className="w-full rounded-xl bg-blue-600 py-3 text-white font-semibold
                       hover:bg-blue-700 transition disabled:opacity-50"
          >
            {loading ? "Setting password..." : "Set Password"}
          </button>
        </form>
      </div>
    </div>
  );
}
