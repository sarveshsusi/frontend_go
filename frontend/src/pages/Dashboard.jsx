import { useEffect, useRef, useState, useContext } from "react";
import { useAuth } from "../auth/useAuth";
import usePageTitle from "../components/hooks/usePageTitle";
import { getAdminDashboard } from "../api/dashboard.api";
import api from "../api/axios";
import { Search, Filter, ChevronLeft, ChevronRight, Calendar } from "lucide-react";
import { ToastContext } from "../components/toast/toastContext";
import { SkeletonTable } from "../components/skeleton/Skeleton";
import { motion } from "framer-motion";

const CARD_COUNT = 4;
const CARD_HEIGHT = 96;

export default function Dashboard() {
  usePageTitle("Dashboard • Vsmart");

  const { user } = useAuth();
  const toastContext = useContext(ToastContext);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef(null);

  // Table state
  const [tickets, setTickets] = useState([]);
  const [totalTickets, setTotalTickets] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // Filters
  const [filters, setFilters] = useState({
    company: "",
    contract_type: "",
    status: "",
    start_date: "",
    end_date: "",
  });

  const [showFilters, setShowFilters] = useState(false);

  /* ================= FETCH STATS ================= */
  useEffect(() => {
    if (!user || user.role !== "admin") return;

    let mounted = true;

    (async () => {
      try {
        const res = await getAdminDashboard();
        if (mounted) setStats(res.data);
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => (mounted = false);
  }, [user]);

  /* ================= FETCH TICKETS ================= */
  useEffect(() => {
    if (!user || user.role !== "admin") return;

    (async () => {
      setTicketsLoading(true);
      try {
        const params = new URLSearchParams({
          page: currentPage.toString(),
          limit: itemsPerPage.toString(),
        });

        if (filters.company) params.append("company", filters.company);
        if (filters.contract_type)
          params.append("contract_type", filters.contract_type);
        if (filters.status) params.append("status", filters.status);
        if (filters.start_date) params.append("start_date", filters.start_date);
        if (filters.end_date) params.append("end_date", filters.end_date);

        const res = await api.get(
          `/admin/dashboard/tickets?${params.toString()}`
        );
        // console.log(tickets);
        
        setTickets(res.data?.tickets || []);
        setTotalTickets(res.data?.total || 0);
      } catch (error) {
        if (toastContext?.showToast) {
          toastContext.showToast("Failed to load tickets", "error");
        }
        console.error(error);
      } finally {
        setTicketsLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, currentPage, filters]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setFilters({
      company: "",
      contract_type: "",
      status: "",
      start_date: "",
      end_date: "",
    });
    setCurrentPage(1);
  };

  if (!user || user.role !== "admin") return null;

  const cards = stats
    ? [
        { label: "Users", value: stats.users },
        { label: "Total Tickets", value: stats.tickets },
        { label: "Pending Tickets", value: stats.pending_tickets },
        { label: "Closed Tickets", value: stats.closed_tickets },
      ]
    : Array(CARD_COUNT).fill(null);

  const onScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, clientWidth } = scrollRef.current;
    setActiveIndex(Math.round(scrollLeft / (clientWidth * 0.85)));
  };

  const totalPages = Math.ceil(totalTickets / itemsPerPage);

  return (
    <div className="min-h-screen bg-gray-50 px-3 py-4 sm:px-6 sm:py-6 md:px-8 md:py-8">
      <div className="max-w-full mx-auto space-y-4 sm:space-y-6">
        <motion.h1
  initial={{ opacity: 0, y: 12 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.6, ease: "easeOut" }}
  className="text-xl sm:text-2xl md:text-3xl font-bold mb-3 sm:mb-6"
>
  Welcome{" "}
  <motion.span
    initial={{ scale: 0.95 }}
    animate={{ scale: 1 }}
    transition={{ delay: 0.3, type: "spring", stiffness: 120 }}
    className="text-blue-600 text-2xl sm:text-3xl inline-block"
  >
    {user.name}
  </motion.span>{" "}
  👋🏼
</motion.h1>
        {/* ================= MOBILE CAROUSEL ================= */}
        <div className="sm:hidden">
          <div
            ref={scrollRef}
            onScroll={onScroll}
            className="
              flex gap-2 overflow-x-auto
              snap-x snap-mandatory
              scrollbar-hide
              touch-pan-x
              scroll-smooth
              pb-2
            "
            style={{ WebkitOverflowScrolling: "touch" }}
          >
            {cards.map((item, i) => (
              <div
                key={i}
                className="snap-center shrink-0"
                style={{ width: "85%" }}
              >
                {loading ? (
                  <StatSkeleton />
                ) : (
                  <Stat label={item.label} value={item.value} />
                )}
              </div>
            ))}
          </div>

          {/* DOTS */}
          <div className="flex justify-center gap-1.5 mt-2">
            {cards.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 w-1.5 rounded-full transition ${
                  activeIndex === i ? "bg-blue-600" : "bg-gray-300"
                }`}
              />
            ))}
          </div>
        </div>

        {/* ================= TABLET & DESKTOP GRID ================= */}
        <div className="hidden sm:grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 md:gap-4">
          {cards.map((item, i) =>
            loading ? (
              <StatSkeleton key={i} />
            ) : (
              <Stat key={item.label} label={item.label} value={item.value} />
            )
          )}
        </div>

        {/* ================= TICKETS TABLE ================= */}
        <div className="mt-6 sm:mt-8">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            {/* HEADER */}
            <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 border-b border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <h2 className="text-lg sm:text-xl font-bold text-gray-900">All Tickets</h2>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg transition text-xs sm:text-sm font-semibold w-full sm:w-auto justify-center sm:justify-start"
              >
                <Filter className="h-4 w-4" />
                <span>Filters</span>
              </button>
            </div>

            {/* FILTERS */}
            {showFilters && (
              <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 bg-blue-50 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2 sm:gap-3">
                <input
                  type="text"
                  placeholder="Search company..."
                  value={filters.company}
                  onChange={(e) =>
                    handleFilterChange("company", e.target.value)
                  }
                  className="px-2 sm:px-3 py-2 border border-gray-300 rounded-lg text-xs sm:text-sm focus:ring-2 focus:ring-blue-500"
                />

                <select
                  value={filters.contract_type}
                  onChange={(e) =>
                    handleFilterChange("contract_type", e.target.value)
                  }
                  className="px-2 sm:px-3 py-2 border border-gray-300 rounded-lg text-xs sm:text-sm focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Contract Types</option>
                  <option value="AMC">AMC</option>
                  <option value="Warranty">Warranty</option>
                </select>

                <select
                  value={filters.status}
                  onChange={(e) =>
                    handleFilterChange("status", e.target.value)
                  }
                  className="px-2 sm:px-3 py-2 border border-gray-300 rounded-lg text-xs sm:text-sm focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Status</option>
                  <option value="Open">Open</option>
                  <option value="Assigned">Assigned</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Closed">Closed</option>
                </select>

                <input
                  type="date"
                  value={filters.start_date}
                  onChange={(e) =>
                    handleFilterChange("start_date", e.target.value)
                  }
                  className="px-2 sm:px-3 py-2 border border-gray-300 rounded-lg text-xs sm:text-sm focus:ring-2 focus:ring-blue-500"
                />

                <input
                  type="date"
                  value={filters.end_date}
                  onChange={(e) =>
                    handleFilterChange("end_date", e.target.value)
                  }
                  className="px-2 sm:px-3 py-2 border border-gray-300 rounded-lg text-xs sm:text-sm focus:ring-2 focus:ring-blue-500"
                />

                <button
                  onClick={handleClearFilters}
                  className="px-3 sm:px-4 py-2 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 rounded-lg text-xs sm:text-sm font-semibold transition"
                >
                  Clear
                </button>
              </div>
            )}

            {/* TABLE - DESKTOP & MOBILE */}
            <div className="overflow-hidden">
              {ticketsLoading ? (
                <SkeletonTable rows={5} columns={5} />
              ) : tickets.length === 0 ? (
                <div className="p-6 sm:p-8 text-center text-gray-600 text-sm">
                  No tickets found
                </div>
              ) : (
                <>
                  {/* Mobile Card View */}
                  <div className="md:hidden space-y-2 p-3 sm:p-4">
                    {tickets.map((ticket) => (
                      <div key={ticket.id} className="bg-slate-50 border border-slate-200 rounded-lg p-3 hover:shadow-sm transition-shadow">
                        {/* Header */}
                        <div className="flex items-start justify-between mb-2 pb-2 border-b border-slate-200">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-slate-500 uppercase">Ticket ID</p>
                            <p className="text-sm font-mono text-slate-900">#{ticket.id?.slice(0, 8)}</p>
                          </div>
                          <StatusBadge status={ticket.status} />
                        </div>

                        {/* Title & Description */}
                        <div className="mb-2 pb-2 border-b border-slate-200">
                          <p className="text-sm font-semibold text-slate-900">{ticket.title}</p>
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{ticket.description?.substring(0, 60)}...</p>
                        </div>

                        {/* Company & Contract */}
                        <div className="grid grid-cols-2 gap-2 mb-2">
                          <div>
                            <p className="text-xs font-medium text-slate-500 uppercase">Company</p>
                            <p className="text-xs sm:text-sm text-slate-700 mt-0.5 truncate">{ticket.customer?.company?.name || "N/A"}</p>
                          </div>
                          <div>
                            <p className="text-xs font-medium text-slate-500 uppercase">Contract</p>
                            <p className="text-xs sm:text-sm font-semibold text-slate-900 mt-0.5">{ticket.customer_solution?.contract_type || "N/A"}</p>
                          </div>
                        </div>

                        {/* Dates */}
                        {(ticket.customer_solution?.amc_start_date || ticket.customer_solution?.warranty_start_date) && (
                          <div className="pt-2 border-t border-slate-200 text-xs text-slate-600 space-y-0.5">
                            {ticket.customer_solution?.amc_start_date && (
                              <p>AMC: {new Date(ticket.customer_solution.amc_start_date).toLocaleDateString()}</p>
                            )}
                            {ticket.customer_solution?.warranty_start_date && (
                              <p>WTY: {new Date(ticket.customer_solution.warranty_start_date).toLocaleDateString()}</p>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Desktop Table View */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50">
                          <th className="px-3 sm:px-4 md:px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wide">
                            Ticket ID
                          </th>
                          <th className="px-3 sm:px-4 md:px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wide">
                            Title
                          </th>
                          <th className="px-3 sm:px-4 md:px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wide">
                            Company
                          </th>
                          <th className="px-3 sm:px-4 md:px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wide">
                            Contract
                          </th>
                          <th className="px-3 sm:px-4 md:px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wide">
                            Status
                          </th>
                          <th className="px-3 sm:px-4 md:px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wide">
                            Created
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {tickets.map((ticket) => (
                          <tr key={ticket.id} className="hover:bg-slate-50 transition">
                            <td className="px-3 sm:px-4 md:px-6 py-3 text-xs sm:text-sm text-gray-600">
                              #{ticket.id?.slice(0, 8)}
                            </td>
                            <td className="px-3 sm:px-4 md:px-6 py-3">
                              <p className="text-xs sm:text-sm font-semibold text-gray-900">
                                {ticket.title}
                              </p>
                              <p className="text-xs text-gray-600 mt-0.5">
                                {ticket.description?.substring(0, 50)}...
                              </p>
                            </td>
                            <td className="px-3 sm:px-4 md:px-6 py-3 text-xs sm:text-sm text-gray-700">
                              {ticket.customer?.company?.name || "N/A"}
                            </td>
                            <td className="px-3 sm:px-4 md:px-6 py-3 text-xs sm:text-sm">
                              <div>
                                <p className="font-semibold text-gray-900">
                                  {ticket.customer_solution?.contract_type ||
                                    "N/A"}
                                </p>
                                {ticket.customer_solution?.amc_start_date && (
                                  <p className="text-xs text-gray-600">
                                    AMC:{" "}
                                    {new Date(
                                      ticket.customer_solution.amc_start_date
                                    ).toLocaleDateString()}
                                  </p>
                                )}
                                {ticket.customer_solution?.warranty_start_date && (
                                  <p className="text-xs text-gray-600">
                                    WTY:{" "}
                                    {new Date(
                                      ticket.customer_solution.warranty_start_date
                                    ).toLocaleDateString()}
                                  </p>
                                )}
                              </div>
                            </td>
                            <td className="px-3 sm:px-4 md:px-6 py-3 text-xs sm:text-sm">
                              <StatusBadge status={ticket.status} />
                            </td>
                            <td className="px-3 sm:px-4 md:px-6 py-3 text-xs sm:text-sm text-gray-600">
                              {new Date(ticket.created_at).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>

            {/* PAGINATION */}
            {!ticketsLoading && tickets.length > 0 && (
              <div className="px-3 sm:px-4 md:px-6 py-3 sm:py-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                <p className="text-xs sm:text-sm text-gray-600 text-center sm:text-left">
                  Showing {(currentPage - 1) * itemsPerPage + 1} to{" "}
                  {Math.min(currentPage * itemsPerPage, totalTickets)} of{" "}
                  {totalTickets} tickets
                </p>

                <div className="flex items-center gap-1 sm:gap-2">
                  <button
                    onClick={() =>
                      setCurrentPage((prev) => Math.max(prev - 1, 1))
                    }
                    disabled={currentPage === 1}
                    className="inline-flex items-center justify-center h-8 w-8 sm:h-10 sm:w-10 rounded-lg border border-gray-300 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .slice(
                      Math.max(currentPage - 2, 0),
                      Math.min(currentPage + 1, totalPages)
                    )
                    .map((page) => (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`h-8 w-8 sm:h-10 sm:w-10 rounded-lg font-semibold transition text-xs sm:text-sm ${
                          currentPage === page
                            ? "bg-blue-600 text-white"
                            : "border border-gray-300 text-gray-700 hover:bg-gray-100"
                        }`}
                      >
                        {page}
                      </button>
                    ))}

                  <button
                    onClick={() =>
                      setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                    }
                    disabled={currentPage === totalPages}
                    className="inline-flex items-center justify-center h-8 w-8 sm:h-10 sm:w-10 rounded-lg border border-gray-300 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================= CARD ================= */
function Stat({ label, value }) {
  return (
    <div
      className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 md:p-5 shadow-sm"
      style={{ minHeight: CARD_HEIGHT }}
    >
      <p className="text-xs sm:text-sm text-gray-600">{label}</p>
      <p className="text-base sm:text-lg md:text-xl font-semibold text-gray-900 mt-2">{value}</p>
    </div>
  );
}

/* ================= SKELETON ================= */
function StatSkeleton() {
  return (
    <div
      className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 md:p-5 shadow-sm animate-pulse"
      style={{ minHeight: CARD_HEIGHT }}
    >
      <div className="h-3 w-24 bg-gray-200 rounded mb-2 sm:mb-3" />
      <div className="h-6 sm:h-8 w-16 bg-gray-300 rounded" />
    </div>
  );
}

/* ================= STATUS BADGE ================= */
function StatusBadge({ status }) {
  const statusColors = {
    Open: "bg-yellow-100 text-yellow-800",
    Assigned: "bg-blue-100 text-blue-800",
    "In Progress": "bg-purple-100 text-purple-800",
    Closed: "bg-green-100 text-green-800",
  };

  return (
    <span
      className={`px-3 py-1 rounded-full text-xs font-semibold ${
        statusColors[status] || "bg-gray-100 text-gray-800"
      }`}
    >
      {status}
    </span>
  );
}
