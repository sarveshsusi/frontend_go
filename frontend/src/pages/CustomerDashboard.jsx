import React, { useState, useEffect, useCallback } from 'react';
import { AlertCircle } from 'lucide-react';
import { useAuth } from '../auth/useAuth';
import usePageTitle from '../components/hooks/usePageTitle';
import { getCustomerDashboard, getCustomerDashboardCheckpoints } from '../api/dashboard.api';
import Modal from '../components/Modal/Modal';
import { motion } from 'framer-motion';

const CARD_HEIGHT = 96;

export default function CustomerDashboard() {
  usePageTitle("Customer Dashboard • Vsmart");
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalTickets: 0,
    openTickets: 0,
    closedTickets: 0,
    inProgress: 0
  });
  const [checkpoints, setCheckpoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    type: 'info'
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      
      const statsRes = await getCustomerDashboard();
      const statsData = statsRes.data || {};
      setStats({
        totalTickets: statsData.total_tickets || 0,
        openTickets: statsData.open_tickets || 0,
        closedTickets: statsData.closed_tickets || 0,
        inProgress: statsData.in_progress || 0
      });
      
      try {
        const checkpointsRes = await getCustomerDashboardCheckpoints();
        let checkpointsData = checkpointsRes.data || [];
        if (!Array.isArray(checkpointsData)) {
          checkpointsData = checkpointsData.data && Array.isArray(checkpointsData.data) ? checkpointsData.data : [];
        }
        setCheckpoints(checkpointsData);
      } catch {
        setCheckpoints([]);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.error || 'Failed to load dashboard data';
      setError(errorMsg);
      showModal('Error', errorMsg, 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  const showModal = (title, message, type = 'info') => {
    setModal({ isOpen: true, title, message, type });
  };

  const closeModal = () => {
    setModal({ ...modal, isOpen: false });
  };

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 px-4 py-4 sm:px-6 sm:py-6 md:px-8 md:py-8 pb-24 lg:pb-8">
        <div className="max-w-full mx-auto space-y-6">
          <h1 className="text-2xl sm:text-3xl font-bold mb-6"></h1>
          <div className="hidden sm:grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {[...Array(4)].map((_, i) => (
              <StatSkeleton key={i} />
            ))}
          </div>
          
          {/* Tickets Skeleton */}
          <div className="mt-10">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-4 sm:px-6 py-4 border-b border-slate-200">
                <div className="h-6 w-32 bg-gray-200 rounded animate-pulse" />
              </div>
              
              {/* Mobile Cards Skeleton */}
              <div className="lg:hidden space-y-3 p-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                    <div className="h-4 w-3/4 bg-gray-200 rounded mb-3 animate-pulse" />
                    <div className="grid grid-cols-2 gap-4">
                      <div className="h-4 w-20 bg-gray-200 rounded animate-pulse" />
                      <div className="h-4 w-20 bg-gray-200 rounded animate-pulse" />
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Desktop Table Skeleton */}
              <div className="hidden lg:block">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50">
                      <th className="px-4 sm:px-6 py-3 text-left">
                        <div className="h-4 w-20 bg-gray-200 rounded animate-pulse" />
                      </th>
                      <th className="px-4 sm:px-6 py-3 text-left">
                        <div className="h-4 w-16 bg-gray-200 rounded animate-pulse" />
                      </th>
                      <th className="px-4 sm:px-6 py-3 text-left">
                        <div className="h-4 w-20 bg-gray-200 rounded animate-pulse" />
                      </th>
                      <th className="px-4 sm:px-6 py-3 text-left">
                        <div className="h-4 w-20 bg-gray-200 rounded animate-pulse" />
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...Array(3)].map((_, i) => (
                      <tr key={i} className="border-b border-slate-200">
                        <td className="px-4 sm:px-6 py-4">
                          <div className="h-4 w-3/4 bg-gray-200 rounded animate-pulse" />
                        </td>
                        <td className="px-4 sm:px-6 py-4">
                          <div className="h-6 w-20 bg-gray-200 rounded animate-pulse" />
                        </td>
                        <td className="px-4 sm:px-6 py-4">
                          <div className="h-4 w-24 bg-gray-200 rounded animate-pulse" />
                        </td>
                        <td className="px-4 sm:px-6 py-4">
                          <div className="h-4 w-24 bg-gray-200 rounded animate-pulse" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error && !stats.totalTickets) {
    return (
      <div className="min-h-screen bg-gray-50 px-4 py-4 sm:px-6 sm:py-6 md:px-8 md:py-8 pb-safe">
        <div className="max-w-full mx-auto space-y-6">
          <h1 className="text-2xl sm:text-3xl font-bold mb-6"></h1>
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 flex gap-4">
            <AlertCircle className="h-6 w-6 text-red-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-red-900">Error Loading Dashboard</h3>
              <p className="text-red-700 text-sm mt-1">{error}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const totalTickets = stats.totalTickets || 0;
  const openTickets = stats.openTickets || 0;
  const closedTickets = stats.closedTickets || 0;
  const inProgressTickets = stats.inProgress || 0;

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
            {user?.name || "Guest"}
          </motion.span>{" "}
          👋🏼
        </motion.h1>

        <div className="hidden sm:grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Stat label="Total Raised" value={totalTickets} />
          <Stat label="Open" value={openTickets} />
          <Stat label="In Progress" value={inProgressTickets} />
          <Stat label="Closed" value={closedTickets} />
        </div>

        <div className="mt-10">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-4 sm:px-6 py-4 border-b border-slate-200">
              <h2 className="text-xl font-bold text-gray-900">My Tickets</h2>
            </div>

            {checkpoints.length === 0 ? (
              <div className="p-8 text-center text-gray-600">
                No tickets found
              </div>
            ) : (
              <>
                {/* Mobile Card View */}
                <div className="lg:hidden space-y-3 p-4">
                  {checkpoints.map((ticket, index) => (
                    <div key={ticket.id || index} className="bg-slate-50 border border-slate-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between mb-3 pb-3 border-b border-slate-100">
                        <p className="text-sm font-semibold text-gray-900 flex-1">{ticket.title || 'Untitled'}</p>
                        <StatusBadge status={ticket.status} />
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-xs font-medium text-gray-500 uppercase">Created</p>
                          <p className="text-gray-700 mt-1">{formatDate(ticket.created_at)}</p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-gray-500 uppercase">Updated</p>
                          <p className="text-gray-700 mt-1">{formatDate(ticket.updated_at)}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table View */}
                <div className="hidden lg:block overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50">
                        <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wide">
                          Title
                        </th>
                        <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wide">
                          Status
                        </th>
                        <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wide">
                          Created
                        </th>
                        <th className="px-4 sm:px-6 py-3 text-left text-xs font-semibold text-gray-900 uppercase tracking-wide">
                          Updated
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {checkpoints.map((ticket, index) => (
                        <tr key={ticket.id || index} className="border-b border-slate-200 hover:bg-slate-50 transition">
                          <td className="px-4 sm:px-6 py-4 text-sm text-gray-900 font-medium">
                            {ticket.title || 'Untitled'}
                          </td>
                          <td className="px-4 sm:px-6 py-4 text-sm">
                            <StatusBadge status={ticket.status} />
                          </td>
                          <td className="px-4 sm:px-6 py-4 text-sm text-gray-600">
                            {formatDate(ticket.created_at)}
                          </td>
                          <td className="px-4 sm:px-6 py-4 text-sm text-gray-600">
                            {formatDate(ticket.updated_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {modal.isOpen && (
        <Modal
          isOpen={modal.isOpen}
          onClose={closeModal}
          title={modal.title}
          message={modal.message}
          type={modal.type}
        />
      )}
    </div>
  );
}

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

function formatDate(dateString) {
  if (!dateString) return 'N/A';
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  } catch (err) {
    return err;
  }
}
