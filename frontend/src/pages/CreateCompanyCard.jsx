import { useState } from "react";
import { Loader2 } from "lucide-react";
import { createCompany } from "../api/company.api";
import { useToast } from "../components/toast/usetoast";

export default function CreateCompanyCard({ onCreated }) {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();

  const submit = async () => {
    if (!name.trim()) {
      showToast("Company name is required", "error");
      return;
    }

    try {
      setLoading(true);

      await createCompany({
        name: name.trim(),
      });

      showToast("Company created successfully", "success");
      setName("");
      onCreated?.();
    } catch (err) {
      const errorMsg = err.response?.data?.error || "Failed to create company";
      showToast(errorMsg, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg border border-slate-300 p-4 sm:p-5 md:p-6 shadow-sm">
      <h2 className="text-sm sm:text-base font-semibold mb-1">Create Company</h2>
      <p className="text-xs sm:text-sm text-slate-500 mb-4 sm:mb-6">
        Companies are used when creating customers.
      </p>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 sm:gap-4">
        <div className="flex-1">
          <label className="block text-xs sm:text-sm font-medium text-slate-700 mb-2">Company Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && !loading && submit()}
            disabled={loading}
            className="w-full rounded-lg border border-slate-300 px-3 sm:px-4 py-2 sm:py-2.5 text-xs sm:text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-slate-50 disabled:cursor-not-allowed transition-colors"
            placeholder="e.g. Acme Corp"
          />
        </div>

        <button
          onClick={submit}
          disabled={loading}
          className="inline-flex items-center justify-center sm:justify-start gap-2 rounded-lg bg-blue-600 px-4 sm:px-6 py-2 sm:py-2.5 text-white text-xs sm:text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap h-10 sm:h-auto"
        >
          {loading ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              <span className="hidden sm:inline">Creating...</span>
              <span className="sm:hidden">...</span>
            </>
          ) : (
            <>
              <span className="text-lg">+</span>
              <span className="hidden sm:inline">Create Company</span>
              <span className="sm:hidden">Create</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
