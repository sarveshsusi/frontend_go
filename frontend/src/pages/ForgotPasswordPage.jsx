import { useState } from "react"
import api from "../api/axios"
import { Mail, ArrowLeft, Loader2 } from "lucide-react"
import { Link } from "react-router-dom"

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState("")
  const [error, setError] = useState("")

  const submit = async (e) => {
    e.preventDefault()
    setError("")
    setSuccess("")
    setLoading(true)

    try {
      await api.post("/auth/forgot-password", { email })

      // 🔒 Always show same success message
      setSuccess(
        "If an account exists for this email, a password reset link has been sent."
      )
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-white to-slate-100 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl sm:p-8 animate-fade-in">
        
        {/* HEADER */}
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 animate-pop">
            <Mail className="h-6 w-6 text-blue-600" />
          </div>

          <h1 className="text-2xl font-semibold text-slate-900">
            Forgot your password?
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Enter your email and we’ll send you a reset link.
          </p>
        </div>

        {/* FORM */}
        <form onSubmit={submit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Email address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm
                         outline-none transition-all duration-200
                         focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* ERROR */}
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-600 animate-shake">
              {error}
            </div>
          )}

          {/* SUCCESS */}
          {success && (
            <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-600 animate-fade-in">
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="relative flex w-full items-center justify-center gap-2 rounded-xl
                       bg-blue-600 px-4 py-3 text-sm font-semibold text-white
                       transition-all hover:bg-blue-700 active:scale-[0.98]
                       disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && (
              <Loader2 className="h-4 w-4 animate-spin" />
            )}
            Send reset link
          </button>
        </form>

        {/* FOOTER */}
        <div className="mt-6 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1 text-sm text-slate-500
                       transition hover:text-slate-900"
          >
            <ArrowLeft size={14} />
            Back to login
          </Link>
        </div>
      </div>

      {/* Animations */}
      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes pop {
          0% { transform: scale(0.85); opacity: 0; }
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
  )
}
