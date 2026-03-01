import { useState } from "react";
import { createTicket } from "../api/ticket.api";
import { useToast } from "../components/toast/usetoast";

export default function CreateTicket() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();

  /* =========================
     SUBMIT
  ========================= */
  const submit = async (e) => {
    e.preventDefault();

    if (!title.trim() || !description.trim()) {
      showToast("Please fill all fields", "error");
      return;
    }

    // Prevent double submission
    if (loading) return;

    setLoading(true);
    try {
      await createTicket({
        title: title.trim(),
        description: description.trim(),
      });

      showToast("Ticket created successfully", "success");

      // Clear form after successful submission
      setTitle("");
      setDescription("");
    } catch (err) {
      showToast(err.response?.data?.error || "Ticket creation failed", "error");
    } finally {
      setLoading(false);
    }
  };

  /* =========================
     UI
  ========================= */
  return (
    <div className="min-h-screen bg-gray-50 px-4 py-4 sm:px-6 sm:py-6 md:px-8 md:py-8 pb-24 lg:pb-8">
      <div className="max-w-2xl mx-auto">
        <form
          onSubmit={submit}
          className="bg-white rounded-lg border border-slate-300 p-6 sm:p-8 shadow-sm"
        >
          <h2 className="text-xl sm:text-2xl font-bold mb-6">Raise a Support Ticket</h2>

          {/* TITLE */}
          <div className="mb-5 sm:mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Issue Title
              <span className="text-red-500 ml-1">*</span>
            </label>
            <input
              className="w-full border border-slate-300 rounded-lg px-4 py-2.5 sm:py-3 text-sm sm:text-base placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-slate-50 disabled:cursor-not-allowed transition-colors"
              placeholder="Brief title of your issue"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          {/* DESCRIPTION */}
          <div className="mb-6 sm:mb-8">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Description
              <span className="text-red-500 ml-1">*</span>
            </label>
            <textarea
              className="w-full border border-slate-300 rounded-lg px-4 py-2.5 sm:py-3 text-sm sm:text-base placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-slate-50 disabled:cursor-not-allowed transition-colors resize-none min-h-32 sm:min-h-40"
              placeholder="Describe the issue in detail..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          <button
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 sm:py-3 rounded-lg font-semibold text-sm sm:text-base disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? "Submitting..." : "Submit Ticket"}
          </button>
        </form>
      </div>
    </div>
  );
}
