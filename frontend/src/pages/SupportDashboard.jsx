import { useEffect, useState, useContext } from "react";
import { useAuth } from "../auth/useAuth";
import usePageTitle from "../components/hooks/usePageTitle";
import api from "../api/axios";
import { AlertCircle, Clock, CheckCircle, Zap, Calendar } from "lucide-react";
import { ToastContext } from "../components/toast/toastContext";
import { getSupportTickets } from "../api/ticket.api";
import { SkeletonTicketCard } from "../components/skeleton/Skeleton";
import { motion } from "framer-motion";

const CARD_COUNT = 4;
const CARD_HEIGHT = 96;

export default function SupportDashboard() {
  usePageTitle("Support Dashboard • Vsmart");

  const { user } = useAuth();
  const toastContext = useContext(ToastContext);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [tickets, setTickets] = useState([]);
  const [amcLoading, setAmcLoading] = useState(false);
  const [amcs, setAmcs] = useState([]);

  /* ================= FETCH STATS ================= */
  useEffect(() => {
    if (!user || user.role !== "support") return;

    let mounted = true;

    (async () => {
      try {
        const res = await api.get("/support/dashboard");
        if (mounted) setStats(res.data);
      } catch (err) {
        console.error("Failed to load dashboard stats:", err);
        if (toastContext?.showToast) {
          toastContext.showToast("Failed to load dashboard data", "error");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => (mounted = false);
  }, [user, toastContext]);

  /* ================= FETCH TICKETS ================= */
  useEffect(() => {
    if (!user || user.role !== "support") return;

    (async () => {
      setTicketsLoading(true);
      try {
        const res = await getSupportTickets();
        setTickets(Array.isArray(res.data) ? res.data : []);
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
  }, [user]);

  /* ================= FETCH AMC ASSIGNMENTS ================= */
  useEffect(() => {
    if (!user || user.role !== "support") return;

    let mounted = true;

    (async () => {
      setAmcLoading(true);
      try {
        const res = await api.get("/support/amc-assignments");
        if (mounted) {
          setAmcs(Array.isArray(res.data) ? res.data : []);
        }
      } catch (error) {
        if (mounted) {
          if (toastContext?.showToast) {
            toastContext.showToast("Failed to load AMC assignments", "error");
          }
          console.error(error);
        }
      } finally {
        if (mounted) {
          setAmcLoading(false);
        }
      }
    })();

    return () => (mounted = false);
  }, [user, toastContext]);

  if (!user || user.role !== "support") return null;

  const cards = stats
    ? [
        { label: "Total Tickets", value: stats.total_tickets || 0 },
        { label: "Closed Tickets", value: stats.closed_tickets || 0 },
        { label: "Pending Tickets", value: stats.pending_tickets || 0 },
        { label: "Open Tickets", value: stats.open_tickets || 0 },
      ]
    : Array(CARD_COUNT).fill(null);

  const totalTickets = stats?.total_tickets || 0;
  const closedTickets = stats?.closed_tickets || 0;
  const pendingTickets = stats?.pending_tickets || 0;
  const assignedTickets = tickets.filter((t) => t.status === "Assigned").length;
  const inProgressTickets = tickets.filter((t) => t.status === "In Progress").length;

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-4 sm:px-6 sm:py-6 md:px-8 md:py-8 pb-24 lg:pb-8">
      <div className="max-w-full mx-auto space-y-6">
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
            {user?.name || "Support"}
          </motion.span>{" "}
          👋🏼
        </motion.h1>

        {/* ================= STATS GRID ================= */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {cards.map((item, i) =>
            loading ? (
              <StatSkeleton key={i} />
            ) : (
              <Stat key={item.label} label={item.label} value={item.value} />
            )
          )}
        </div>

        {/* ================= SUMMARY CARDS ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-8">
          {/* Closure Rate */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-600 mb-2">Closure Rate</h3>
            <div className="flex items-end gap-2">
              <span className="text-2xl font-bold text-gray-900">
                {totalTickets > 0 ? Math.round((closedTickets / totalTickets) * 100) : 0}%
              </span>
              <span className="text-xs text-gray-500 pb-1">
                {closedTickets} / {totalTickets}
              </span>
            </div>
            <div className="mt-3 w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-green-500 h-2 rounded-full"
                style={{ width: `${totalTickets > 0 ? (closedTickets / totalTickets) * 100 : 0}%` }}
              />
            </div>
          </div>

          {/* Pending Rate */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-600 mb-2">Pending Rate</h3>
            <div className="flex items-end gap-2">
              <span className="text-2xl font-bold text-gray-900">
                {totalTickets > 0 ? Math.round((pendingTickets / totalTickets) * 100) : 0}%
              </span>
              <span className="text-xs text-gray-500 pb-1">
                {pendingTickets} / {totalTickets}
              </span>
            </div>
            <div className="mt-3 w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-orange-500 h-2 rounded-full"
                style={{ width: `${totalTickets > 0 ? (pendingTickets / totalTickets) * 100 : 0}%` }}
              />
            </div>
          </div>

          {/* Active Tickets */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-600 mb-2">Active Tickets</h3>
            <div className="flex items-end gap-2">
              <span className="text-2xl font-bold text-gray-900">
                {assignedTickets + inProgressTickets}
              </span>
              <span className="text-xs text-gray-500 pb-1">
                In Work
              </span>
            </div>
            <div className="mt-3 w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-500 h-2 rounded-full"
                style={{
                  width: `${
                    totalTickets > 0
                      ? ((assignedTickets + inProgressTickets) / totalTickets) * 100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
        </div>

        {/* ================= MY TICKETS TABLE ================= */}
        <div className="mt-10">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            {/* HEADER */}
            <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <h2 className="text-xl font-bold text-gray-900">My Assigned Tickets</h2>
              <Zap className="h-5 w-5 text-blue-600" />
            </div>

            {/* TICKETS LIST */}
            <div className="divide-y divide-slate-200">
              {ticketsLoading ? (
                <div className="space-y-4 p-4">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <SkeletonTicketCard key={i} />
                  ))}
                </div>
              ) : tickets.length === 0 ? (
                <div className="p-8 text-center">
                  <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-600">No tickets assigned to you</p>
                </div>
              ) : (
                tickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="px-4 sm:px-6 py-4 hover:bg-slate-50 transition"
                  >
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-lg font-bold text-blue-600">
                            #{ticket.id?.slice(0, 8)}
                          </h3>
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(
                              ticket.status
                            )}`}
                          >
                            {ticket.status}
                          </span>
                        </div>
                        <h2 className="text-base font-semibold text-gray-900 mb-1">
                          {ticket.title}
                        </h2>
                        <p className="text-sm text-gray-600">
                          {ticket.description?.substring(0, 100)}...
                        </p>
                        {ticket.target_at && (
                          <p className="text-xs text-gray-500 mt-2">
                            Target: {new Date(ticket.target_at).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {ticket.status === "Assigned" && (
                          <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs font-semibold rounded-full">
                            Ready to Start
                          </span>
                        )}
                        {ticket.status === "In Progress" && (
                          <span className="px-3 py-1 bg-purple-100 text-purple-700 text-xs font-semibold rounded-full">
                            In Work
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* ================= AMC ASSIGNMENTS ================= */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="flex items-center justify-between bg-linear-to-r from-green-50 to-emerald-50 px-4 sm:px-6 py-4 border-b border-slate-200">
              <h2 className="text-xl font-bold text-gray-900">My AMC Assignments</h2>
              <Calendar className="h-5 w-5 text-green-600" />
            </div>

            {/* AMC LIST */}
            <div className="divide-y divide-slate-200">
              {amcLoading ? (
                <div className="space-y-0">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="px-4 sm:px-6 py-4 border-b border-slate-200 animate-pulse">
                      {/* Header Row - Responsive */}
                      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 mb-3">
                        <div className="flex-1 space-y-2">
                          {/* PO Number and Badge */}
                          <div className="flex items-center gap-2 flex-wrap">
                            <div className="h-6 w-32 bg-linear-to-r from-slate-300 to-slate-200 rounded" />
                            <div className="h-6 w-20 bg-linear-to-r from-slate-300 to-slate-200 rounded-full" />
                          </div>
                          {/* Title */}
                          <div className="h-5 w-3/4 bg-linear-to-r from-slate-300 to-slate-200 rounded" />
                        </div>
                        {/* Date - Hidden on mobile */}
                        <div className="hidden sm:block h-5 w-32 bg-linear-to-r from-slate-300 to-slate-200 rounded" />
                      </div>

                      {/* Details Grid - Responsive */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {[1, 2, 3, 4].map((j) => (
                          <div key={j} className="space-y-2">
                            <div className="h-4 w-20 bg-linear-to-r from-slate-200 to-slate-100 rounded" />
                            <div className="h-5 w-full bg-linear-to-r from-slate-300 to-slate-200 rounded" />
                          </div>
                        ))}
                      </div>

                      {/* Description */}
                      <div className="mt-3">
                        <div className="h-4 w-24 bg-linear-to-r from-slate-200 to-slate-100 rounded mb-2" />
                        <div className="space-y-1">
                          <div className="h-3 w-full bg-linear-to-r from-slate-200 to-slate-100 rounded" />
                          <div className="h-3 w-5/6 bg-linear-to-r from-slate-200 to-slate-100 rounded" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : amcs.length === 0 ? (
                <div className="p-8 text-center">
                  <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-600">No AMC assignments yet</p>
                </div>
              ) : (
                amcs.map((amc) => (
                  <div
                    key={amc.id}
                    className="px-4 sm:px-6 py-4 hover:bg-slate-50 transition"
                  >
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-lg font-bold text-green-600">
                            {amc.customer_solution?.po_number || 'N/A'}
                          </h3>
                          <span className="px-3 py-1 bg-green-100 text-green-800 text-xs font-semibold rounded-full">
                            {amc.status?.toUpperCase()}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-gray-900 mb-1">
                          {amc.customer_solution?.customer?.name || 'N/A'}
                        </p>
                        <p className="text-sm text-gray-600 mb-2">
                          {amc.customer_solution?.description}
                        </p>
                        <div className="flex flex-wrap gap-4 text-xs text-gray-500">
                          <span>Start: {new Date(amc.amc_start_date).toLocaleDateString()}</span>
                          <span>End: {new Date(amc.amc_end_date).toLocaleDateString()}</span>
                          <span>Visits: {amc.visits?.filter(v => v.status === 'completed').length}/{amc.visits?.length || 0}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {amc.visits?.filter(v => v.status === 'pending').length > 0 && (
                          <span className="px-3 py-1 bg-yellow-100 text-yellow-700 text-xs font-semibold rounded-full">
                            {amc.visits?.filter(v => v.status === 'pending').length} Pending
                          </span>
                        )}
                        {amc.visits?.filter(v => v.status === 'completed').length > 0 && (
                          <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">
                            {amc.visits?.filter(v => v.status === 'completed').length} Done
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================= STAT CARD ================= */
function Stat({ label, value }) {
  return (
    <div
      className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-sm"
      style={{ minHeight: CARD_HEIGHT }}
    >
      <p className="text-sm text-gray-600">{label}</p>
      <p className="text-lg font-semibold text-gray-900 mt-2">{value}</p>
    </div>
  );
}

/* ================= SKELETON LOADER ================= */
function StatSkeleton() {
  return (
    <div
      className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm animate-pulse"
      style={{ minHeight: CARD_HEIGHT }}
    >
      <div className="h-3 w-24 bg-gray-200 rounded mb-3" />
      <div className="h-8 w-16 bg-gray-300 rounded" />
    </div>
  );
}

/* ================= STATUS COLOR ================= */
function getStatusColor(status) {
  const colors = {
    Open: "bg-yellow-100 text-yellow-800",
    Assigned: "bg-blue-100 text-blue-800",
    "In Progress": "bg-purple-100 text-purple-800",
    Closed: "bg-green-100 text-green-800",
  };
  return colors[status] || "bg-gray-100 text-gray-800";
}
