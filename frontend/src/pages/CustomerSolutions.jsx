import { useEffect, useState } from "react";
import { getMySolutions } from "../api/customerSolution.api";
import { useToast } from "../components/toast/usetoast";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { SkeletonCard } from "../components/skeleton/Skeleton";

function SolutionSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 sm:py-8 md:px-8 md:py-10 pb-24 lg:pb-10">
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <div className="h-10 w-80 bg-slate-200 rounded animate-pulse mb-2" />
          <div className="h-5 w-96 bg-slate-200 rounded animate-pulse" />
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-xl border border-slate-200 p-6 animate-pulse">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-2 h-2 rounded-full bg-slate-200" />
                    <div className="h-6 w-48 bg-slate-200 rounded" />
                  </div>
                  <div className="flex gap-4">
                    <div className="h-4 w-32 bg-slate-200 rounded" />
                    <div className="h-4 w-24 bg-slate-200 rounded" />
                  </div>
                </div>
                <div className="h-8 w-8 bg-slate-200 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function CustomerSolutions() {
  const [solutions, setSolutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const { showToast } = useToast();

  useEffect(() => {
    getMySolutions()
      .then((res) => {
        setSolutions(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        setError("Failed to load your solutions");
        showToast("Failed to load your solutions", "error");
      })
      .finally(() => setLoading(false));
  }, [showToast]);

  if (loading) return <SolutionSkeleton />;
  if (error) return <p className="text-red-600">{error}</p>;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 sm:py-8 md:px-8 md:py-10 pb-24 lg:pb-10">
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-2">
            My Solutions & Contracts
          </h1>
          <p className="text-slate-600">Manage and view all your active solutions and contracts</p>
        </div>

        {!solutions.length && (
          <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm text-center">
            <p className="text-slate-600 text-base">No solutions assigned yet.</p>
          </div>
        )}

        <div className="space-y-4">
          {solutions.map((s) => (
            <div key={s.id} className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all duration-300">
              {/* Summary Card */}
              <div
                onClick={() => setExpandedId(expandedId === s.id ? null : s.id)}
                className="p-5 sm:p-6 cursor-pointer hover:bg-blue-50 transition-all duration-300"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-2 h-2 rounded-full bg-blue-600"></div>
                      <h3 className="font-bold text-lg sm:text-xl text-slate-900 truncate">
                        {s.description || s.solution_title || "Solution"}
                      </h3>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-sm">
                      <div>
                        <span className="text-slate-500">PO Number:</span>
                        <span className="ml-2 font-semibold text-slate-900">{s.po_number}</span>
                      </div>
                      <div className="hidden sm:block text-slate-300">•</div>
                      <div>
                        <span className="text-slate-500">Type:</span>
                        <span className="ml-2 font-semibold text-blue-600">{s.contract_type}</span>
                      </div>
                    </div>
                  </div>
                  <button className="ml-4 p-2 hover:bg-slate-100 rounded-lg transition-colors shrink-0">
                    {expandedId === s.id ? (
                      <ChevronUp className="w-5 h-5 text-blue-600" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-slate-600" />
                    )}
                  </button>
                </div>
              </div>

              {/* Expanded Details */}
              {expandedId === s.id && (
                <div className="border-t border-slate-200 p-6 sm:p-8 bg-slate-50">
                  <div className="space-y-6">
                    {/* Grid Layout for Details */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Solution Name */}
                      <div className="md:col-span-2">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                          Solution Name
                        </label>
                        <p className="text-lg sm:text-xl font-bold text-slate-900 mt-2 p-3 bg-white rounded-lg border border-slate-200">
                          {s.description || s.solution_title || "Solution"}
                        </p>
                      </div>

                      {/* PO Number */}
                      <div>
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                          PO Number
                        </label>
                        <p className="text-base font-semibold text-blue-600 mt-2 p-2.5 bg-white rounded-lg border border-slate-200">
                          {s.po_number}
                        </p>
                      </div>

                      {/* Contract Type */}
                      <div>
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                          Contract Type
                        </label>
                        <div className="mt-2">
                          <span className="inline-block px-4 py-2 bg-blue-100 text-blue-700 rounded-lg font-semibold text-sm">
                            {s.contract_type}
                            {s.amc_type && ` (${s.amc_type})`}
                            {s.chargeable_type && ` (${s.chargeable_type})`}
                          </span>
                        </div>
                      </div>

                      {/* AMC Details */}
                      {s.amc_start_date && (
                        <div>
                          <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                            AMC Period
                          </label>
                          <div className="mt-2 p-3 bg-white rounded-lg border border-slate-200">
                            <p className="text-sm text-slate-900">
                              <span className="font-semibold">{s.amc_start_date}</span>
                              <span className="mx-2 text-slate-400">→</span>
                              <span className="font-semibold">{s.amc_end_date}</span>
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Warranty Details */}
                      {s.warranty_start_date && (
                        <div>
                          <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                            Warranty Period
                          </label>
                          <div className="mt-2 p-3 bg-white rounded-lg border border-slate-200">
                            <p className="text-sm text-slate-900">
                              <span className="font-semibold">{s.warranty_start_date}</span>
                              <span className="mx-2 text-slate-400">→</span>
                              <span className="font-semibold">{s.warranty_end_date}</span>
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Active Status */}
                      <div>
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                          Status
                        </label>
                        <div className="mt-2">
                          <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold ${
                            s.is_active 
                              ? 'bg-green-100 text-green-700' 
                              : 'bg-red-100 text-red-700'
                          }`}>
                            <span className={`w-2 h-2 rounded-full mr-2 ${s.is_active ? 'bg-green-600' : 'bg-red-600'}`}></span>
                            {s.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                      </div>

                      {/* Created Date */}
                      <div>
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                          Created Date
                        </label>
                        <p className="text-sm text-slate-700 mt-2 p-2.5 bg-white rounded-lg border border-slate-200">
                          {new Date(s.created_at).toLocaleDateString('en-IN', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                    </div>

                    {/* Close Button */}
                    <div className="pt-4 border-t border-slate-200">
                      <button
                        onClick={() => setExpandedId(null)}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white font-semibold rounded-lg hover:bg-slate-800 transition-colors duration-200 text-sm"
                      >
                        <X className="w-4 h-4" />
                        Close Details
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
