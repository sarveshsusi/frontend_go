import { useEffect, useState } from "react";
import { getAMCContracts, triggerExpiryCheck } from "../api/contract.api";
import { useToast } from "../components/toast/usetoast";
import { Calendar, AlertTriangle, CheckCircle, Clock, RefreshCw, Building2, User, Mail } from "lucide-react";

/* =========================
   SKELETON LOADER
========================= */
function ContractSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50 px-4 py-4 sm:px-6 sm:py-6 md:px-8 md:py-8 pb-24 lg:pb-8">
      <div className="max-w-full mx-auto space-y-6">
        <div>
          <div className="h-10 w-64 bg-slate-200 rounded animate-pulse mb-2" />
          <div className="h-5 w-96 bg-slate-200 rounded animate-pulse" />
        </div>
        
        {/* Stats skeleton */}
        <div className="hidden sm:grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-xl border border-slate-200 p-6 animate-pulse">
              <div className="h-4 w-24 bg-slate-200 rounded mb-2" />
              <div className="h-8 w-16 bg-slate-200 rounded" />
            </div>
          ))}
        </div>
        
        {/* Table skeleton */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <div className="h-6 w-48 bg-slate-200 rounded animate-pulse" />
          </div>
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="p-4 border-b border-slate-200 flex gap-4 animate-pulse">
              <div className="h-5 w-32 bg-slate-200 rounded" />
              <div className="h-5 w-48 bg-slate-200 rounded" />
              <div className="h-5 w-24 bg-slate-200 rounded" />
              <div className="h-5 w-24 bg-slate-200 rounded" />
              <div className="h-5 w-20 bg-slate-200 rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* =========================
   STATUS BADGE
========================= */
function StatusBadge({ status, daysRemaining }) {
  if (status === "expired") {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700 border border-red-200">
        <AlertTriangle className="w-3.5 h-3.5" />
        Expired
      </span>
    );
  }
  
  if (status === "expiring_soon") {
    // Special handling for 0 days - expires TODAY
    if (daysRemaining === 0) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700 border border-red-200 animate-pulse">
          <AlertTriangle className="w-3.5 h-3.5" />
          Expires Today
        </span>
      );
    }
    
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700 border border-amber-200">
        <Clock className="w-3.5 h-3.5" />
        {daysRemaining} days left
      </span>
    );
  }
  
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700 border border-green-200">
      <CheckCircle className="w-3.5 h-3.5" />
      Active
    </span>
  );
}

/* =========================
   MAIN COMPONENT
========================= */
export default function AdminAMCContracts() {
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;
  const { showToast } = useToast();

  const loadContracts = async () => {
    try {
      const res = await getAMCContracts();
      setContracts(Array.isArray(res.data) ? res.data : []);
    } catch {
      showToast("Failed to load AMC contracts", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContracts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTriggerCheck = async () => {
    setRefreshing(true);
    try {
      await triggerExpiryCheck();
      showToast("Expiry check triggered. Notifications will be sent.", "success");
      await loadContracts();
    } catch {
      showToast("Failed to trigger expiry check", "error");
    } finally {
      setRefreshing(false);
    }
  };

  // Filter contracts
  const filteredContracts = contracts.filter((c) => {
    if (filter === "all") return true;
    return c.status === filter;
  });

  // Pagination calculation
  const totalPages = Math.ceil(filteredContracts.length / itemsPerPage);
  const paginatedContracts = filteredContracts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Reset to page 1 when filter changes
  const handleFilterChange = (newFilter) => {
    setFilter(newFilter);
    setCurrentPage(1);
  };

  // Stats
  const stats = {
    total: contracts.length,
    active: contracts.filter((c) => c.status === "active").length,
    expiringSoon: contracts.filter((c) => c.status === "expiring_soon").length,
    expired: contracts.filter((c) => c.status === "expired").length,
  };

  if (loading) return <ContractSkeleton />;

  return (
    <div className="min-h-screen bg-gray-50 px-3 py-4 sm:px-6 sm:py-6 md:px-8 md:py-8">
      <div className="max-w-full mx-auto space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900">AMC Contracts</h1>
            <p className="text-xs sm:text-sm text-gray-600 mt-1">Manage and track Annual Maintenance Contracts</p>
          </div>
          <button
            onClick={handleTriggerCheck}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50 text-xs sm:text-sm w-full sm:w-auto"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
            Check Expiries
          </button>
        </div>

        {/* Stats Cards */}
        <div className="hidden sm:grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-sm">
            <p className="text-xs sm:text-sm font-medium text-slate-600">Total Contracts</p>
            <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">{stats.total}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-sm">
            <p className="text-xs sm:text-sm font-medium text-green-600">Active</p>
            <p className="text-2xl sm:text-3xl font-bold text-green-700 mt-2">{stats.active}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-sm">
            <p className="text-xs sm:text-sm font-medium text-amber-600">Expiring Soon</p>
            <p className="text-2xl sm:text-3xl font-bold text-amber-700 mt-2">{stats.expiringSoon}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-sm">
            <p className="text-xs sm:text-sm font-medium text-red-600">Expired</p>
            <p className="text-2xl sm:text-3xl font-bold text-red-700 mt-2">{stats.expired}</p>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
          <div className="flex gap-1 overflow-x-auto pb-0 px-2 sm:px-4 pt-3 sm:pt-4">
            {[
              { key: "all", label: "All", count: stats.total },
              { key: "active", label: "Active", count: stats.active },
              { key: "expiring_soon", label: "Exp.", count: stats.expiringSoon },
              { key: "expired", label: "Expired", count: stats.expired },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => handleFilterChange(tab.key)}
                className={`px-2 sm:px-3 py-2 font-medium text-xs sm:text-sm whitespace-nowrap transition-colors border-b-2 ${
                  filter === tab.key
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>
        </div>

        {/* Contracts Table - Desktop View */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {filteredContracts.length === 0 ? (
            <div className="p-8 sm:p-12 text-center">
              <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-600">No contracts found</p>
            </div>
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="md:hidden space-y-2 p-3 sm:p-4">
                {paginatedContracts.map((contract) => (
                  <div key={contract.id} className="bg-slate-50 rounded-lg border border-slate-200 p-3 hover:shadow-sm transition-shadow">
                    {/* Customer Info */}
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                        <User className="w-4 h-4 text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-slate-900 text-xs sm:text-sm truncate">{contract.customer_name || "N/A"}</p>
                        <div className="flex items-center gap-1 text-xs text-slate-500 mt-0.5">
                          <Building2 className="w-3 h-3 shrink-0" />
                          <span className="truncate">{contract.company_name || "N/A"}</span>
                        </div>
                      </div>
                    </div>

                    {/* Solution */}
                    <div className="mb-2 pb-2 border-b border-slate-200">
                      <p className="text-xs font-medium text-slate-500 uppercase">Solution</p>
                      <p className="text-xs sm:text-sm text-slate-900 font-medium mt-0.5">{contract.solution?.title || "N/A"}</p>
                    </div>

                    {/* PO Number & AMC Type */}
                    <div className="grid grid-cols-2 gap-2 mb-2 pb-2 border-b border-slate-200">
                      <div>
                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">PO Number</p>
                        <p className="text-sm font-mono text-slate-700 mt-1">{contract.po_number}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">AMC Type</p>
                        <span className="inline-block px-2 py-1 mt-1 rounded text-xs font-medium bg-purple-100 text-purple-700">
                          {contract.amc_type || "Standard"}
                        </span>
                      </div>
                    </div>

                    {/* Dates */}
                    <div className="grid grid-cols-2 gap-2 mb-3">
                      <div>
                        <p className="text-xs font-medium text-slate-500 uppercase">Start Date</p>
                        <p className="text-xs sm:text-sm text-slate-900 mt-0.5">
                          {contract.amc_start_date
                            ? new Date(contract.amc_start_date).toLocaleDateString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })
                            : "-"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-slate-500 uppercase">End Date</p>
                        <p className="text-xs sm:text-sm text-slate-900 mt-0.5">
                          {contract.amc_end_date
                            ? new Date(contract.amc_end_date).toLocaleDateString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })
                            : "-"}
                        </p>
                      </div>
                    </div>

                    {/* Status */}
                    <div className="pt-2 border-t border-slate-200">
                      <StatusBadge status={contract.status} daysRemaining={contract.days_remaining} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                        Customer
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                        Solution
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                        PO Number
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                        AMC Type
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                        Start Date
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                        End Date
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {paginatedContracts.map((contract) => (
                      <tr key={contract.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                              <User className="w-5 h-5 text-blue-600" />
                            </div>
                            <div>
                              <p className="font-medium text-slate-900">{contract.customer_name || "N/A"}</p>
                              <div className="flex items-center gap-1 text-sm text-slate-500">
                                <Building2 className="w-3.5 h-3.5" />
                                {contract.company_name || "N/A"}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-900">
                          {contract.solution?.title || "N/A"}
                        </td>
                        <td className="px-4 py-4 text-sm font-mono text-slate-600">
                          {contract.po_number}
                        </td>
                        <td className="px-4 py-4">
                          <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-700">
                            {contract.amc_type || "Standard"}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-600">
                          {contract.amc_start_date
                            ? new Date(contract.amc_start_date).toLocaleDateString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })
                            : "-"}
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-600">
                          {contract.amc_end_date
                            ? new Date(contract.amc_end_date).toLocaleDateString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })
                            : "-"}
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge status={contract.status} daysRemaining={contract.days_remaining} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Pagination Controls */}
        {filteredContracts.length > 0 && (
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="text-xs sm:text-sm text-slate-600">
              Showing <span className="font-semibold">{(currentPage - 1) * itemsPerPage + 1}</span> to <span className="font-semibold">{Math.min(currentPage * itemsPerPage, filteredContracts.length)}</span> of <span className="font-semibold">{filteredContracts.length}</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                ← Prev
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`px-2.5 py-1.5 text-xs sm:text-sm rounded-lg transition-colors ${
                      currentPage === page
                        ? "bg-blue-600 text-white"
                        : "bg-white border border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Next →
              </button>
            </div>
          </div>
        )}

        {/* Info box */}
        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-blue-600 mt-0.5" />
            <div>
              <p className="font-medium text-blue-900">Automatic Notifications</p>
              <p className="text-sm text-blue-700 mt-1">
                The system automatically sends email and in-app notifications to customers at 3 months, 1 month, and 7 days before AMC expiry.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
