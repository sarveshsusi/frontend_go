import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";

export default function VerifyOTP() {
  const { verify2FA } = useAuth();
  const navigate = useNavigate();

  const [otp, setOtp] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const twoFAToken = sessionStorage.getItem("two_fa_token");

  // ❌ No token → block access
  useEffect(() => {
    if (!twoFAToken) {
      navigate("/login", { replace: true });
    }
  }, [twoFAToken, navigate]);

  const submit = async (e) => {
    e.preventDefault();
    if (loading) return;

    setErr("");
    setLoading(true);

    try {
      await verify2FA(otp, twoFAToken);
      sessionStorage.removeItem("two_fa_token");
      navigate("/", { replace: true });
    } catch (err) {
      setErr(err.response?.data?.error || "Invalid or expired OTP");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-slate-50 via-white to-slate-100 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-xl p-6 sm:p-8 animate-fade-in">
        
        {/* Icon */}
        <div className="flex justify-center mb-4">
          <div className="h-14 w-14 rounded-full bg-blue-100 flex items-center justify-center animate-pop">
            <svg
              className="h-7 w-7 text-blue-600"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 11c0-1.657 1.343-3 3-3s3 1.343 3 3v2a3 3 0 01-6 0v-2z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 11V9a7 7 0 0114 0v2"
              />
            </svg>
          </div>
        </div>

        {/* Title */}
        <h1 className="text-2xl font-semibold text-center tracking-tight">
          Verify your identity
        </h1>
        <p className="mt-2 text-center text-sm text-gray-500">
          Enter the 6-digit code sent to your email
        </p>

        {/* Error */}
        {err && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-600 animate-shake">
            {err}
          </div>
        )}

        {/* Form */}
        <form onSubmit={submit} className="mt-6 space-y-6">
          <input
            type="text"
            inputMode="numeric"
            autoFocus
            maxLength={6}
            value={otp}
            onChange={(e) =>
              setOtp(e.target.value.replace(/\D/g, ""))
            }
            placeholder="••••••"
            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-center text-2xl tracking-[0.45em]
                       outline-none transition-all duration-200
                       focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            required
          />

          <button
            type="submit"
            disabled={loading}
            className="relative flex w-full items-center justify-center rounded-xl bg-blue-600 py-3
                       text-sm font-medium text-white transition-all
                       hover:bg-blue-700 active:scale-[0.98]
                       disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading ? (
              <>
                <span className="absolute left-4 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Verifying…
              </>
            ) : (
              "Verify OTP"
            )}
          </button>
        </form>

        {/* Footer */}
        <p className="mt-6 text-center text-xs text-gray-400">
          Didn’t receive the code? Check spam or try again.
        </p>
      </div>

      {/* Animations */}
      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes pop {
          0% { transform: scale(0.8); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes shake {
          0% { transform: translateX(0); }
          25% { transform: translateX(-4px); }
          50% { transform: translateX(4px); }
          75% { transform: translateX(-4px); }
          100% { transform: translateX(0); }
        }
        .animate-fade-in {
          animation: fade-in 0.35s ease-out both;
        }
        .animate-pop {
          animation: pop 0.25s ease-out both;
        }
        .animate-shake {
          animation: shake 0.35s ease-in-out;
        }
      `}</style>
    </div>
  );
}
