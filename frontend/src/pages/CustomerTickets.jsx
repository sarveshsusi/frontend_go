import { useEffect, useState } from "react";
import { getCustomerTickets } from "../api/ticket.api";
import { Link } from "react-router-dom";
import { useToast } from "../components/toast/usetoast";
import { ChevronDown, ChevronUp, X, Calendar, User, Mail, Phone, AlertCircle } from "lucide-react";
import { SkeletonTicketsPage } from "../components/skeleton/Skeleton";

/* ======================================================
   SLA HELPER FUNCTION
====================================================== */
const calculateSLAHours = (priority) => {
  const slaMap = {
    "Low": 10 * 24,      // 10 days = 240 hours
    "Standard": 5 * 24,  // 5 days = 120 hours
    "Critical": 2 * 24,  // 2 days = 48 hours
  };
  return slaMap[priority] || 240;
};

export default function CustomerTickets() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const { showToast } = useToast();

  useEffect(() => {
    getCustomerTickets()
      .then((res) => {
        setTickets(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        showToast("Failed to load tickets", "error");
        setTickets([]);
      })
      .finally(() => setLoading(false));
  }, [showToast]);

  const getStatusColor = (status) => {
    const statusColors = {
      "open": "bg-yellow-100 text-yellow-800",
      "assigned": "bg-blue-100 text-blue-800",
      "in_progress": "bg-purple-100 text-purple-800",
      "resolved": "bg-green-100 text-green-800",
      "closed": "bg-green-100 text-green-800",
      "pending": "bg-orange-100 text-orange-800",
    };
    return statusColors[status?.toLowerCase()] || "bg-gray-100 text-gray-800";
  };

  const getStatusDot = (status) => {
    const statusDots = {
      "open": "bg-yellow-600",
      "assigned": "bg-blue-600",
      "in_progress": "bg-purple-600",
      "resolved": "bg-green-600",
      "closed": "bg-green-600",
      "pending": "bg-orange-600",
    };
    return statusDots[status?.toLowerCase()] || "bg-gray-600";
  };

  if (loading) {
    return <SkeletonTicketsPage />;
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 sm:py-8 md:px-8 md:py-10 pb-24 lg:pb-10">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-2">
            My Tickets
          </h1>
          <p className="text-slate-600 mb-6">View and manage all your support tickets</p>

          <Link
            to="/tickets/new"
            className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap"
          >
            + Create New Ticket
          </Link>
        </div>

        {/* Empty State */}
        {tickets.length === 0 && (
          <div className="bg-white p-12 rounded-xl border border-slate-200 shadow-sm text-center">
            <AlertCircle className="w-12 h-12 text-slate-400 mx-auto mb-4" />
            <p className="text-slate-600 text-base">You haven't created any tickets yet.</p>
            <p className="text-slate-500 text-sm mt-2">Create a new ticket to get support</p>
          </div>
        )}

        {/* Tickets List */}
        <div className="space-y-4">
          {tickets.map((t) => (
            <div
              key={t.id}
              className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden"
            >
              {/* Summary Card */}
              <div
                onClick={() => setExpandedId(expandedId === t.id ? null : t.id)}
                className="p-5 sm:p-6 cursor-pointer hover:bg-blue-50 transition-all duration-300"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    {/* Title and ID */}
                    <div className="flex items-start gap-3 mb-3">
                      <div className="w-2 h-2 rounded-full bg-blue-600 mt-1.5 flex-shrink-0"></div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-lg sm:text-xl text-slate-900 truncate">
                          {t.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-500 mt-1">
                          ID: <span className="font-semibold">{t.id?.slice(0, 8)}...</span>
                        </p>
                      </div>
                    </div>

                    {/* Description */}
                    <p className="text-sm text-slate-600 line-clamp-2 mb-4">
                      {t.description}
                    </p>

                    {/* Meta Information */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <span className="text-slate-500">Status:</span>
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${getStatusColor(t.status)}`}>
                          <span className={`w-2 h-2 rounded-full ${getStatusDot(t.status)}`}></span>
                          {t.status || "N/A"}
                        </span>
                      </div>
                      {t.created_at && (
                        <div className="flex items-center gap-2 text-slate-500">
                          <Calendar className="w-4 h-4" />
                          <span>{new Date(t.created_at).toLocaleDateString('en-IN')}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Expand Button */}
                  <button className="ml-4 p-2 hover:bg-slate-100 rounded-lg transition-colors shrink-0">
                    {expandedId === t.id ? (
                      <ChevronUp className="w-5 h-5 text-blue-600" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-slate-600" />
                    )}
                  </button>
                </div>
              </div>

              {/* Expanded Details */}
              {expandedId === t.id && (
                <div className="border-t border-slate-200 p-6 sm:p-8 bg-slate-50">
                  <div className="space-y-6">
                    {/* Grid Layout for Details */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Ticket Title */}
                      <div className="md:col-span-2">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                          Ticket Title
                        </label>
                        <p className="text-lg sm:text-xl font-bold text-slate-900 mt-2 p-3 bg-white rounded-lg border border-slate-200">
                          {t.title}
                        </p>
                      </div>

                      {/* Ticket ID */}
                      <div>
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                          Ticket ID
                        </label>
                        <p className="text-base font-semibold text-blue-600 mt-2 p-2.5 bg-white rounded-lg border border-slate-200 font-mono text-xs">
                          {t.id}
                        </p>
                      </div>

                      {/* Status */}
                      <div>
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                          Status
                        </label>
                        <div className="mt-2">
                          <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm ${getStatusColor(t.status)}`}>
                            <span className={`w-2 h-2 rounded-full ${getStatusDot(t.status)}`}></span>
                            {t.status || "N/A"}
                          </span>
                        </div>
                      </div>

                      {/* Created Date */}
                      <div>
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                          Created Date
                        </label>
                        <div className="mt-2 p-2.5 bg-white rounded-lg border border-slate-200 flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-slate-500" />
                          <p className="text-sm text-slate-700">
                            {t.created_at
                              ? new Date(t.created_at).toLocaleDateString('en-IN', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })
                              : "N/A"}
                          </p>
                        </div>
                      </div>

                      {/* Updated Date */}
                      {t.updated_at && (
                        <div>
                          <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                            Last Updated
                          </label>
                          <div className="mt-2 p-2.5 bg-white rounded-lg border border-slate-200 flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-slate-500" />
                            <p className="text-sm text-slate-700">
                              {new Date(t.updated_at).toLocaleDateString('en-IN', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Description */}
                      <div className="md:col-span-2">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                          Description
                        </label>
                        <p className="text-sm text-slate-700 mt-2 p-3 bg-white rounded-lg border border-slate-200 whitespace-pre-wrap">
                          {t.description || "No description provided"}
                        </p>
                      </div>

                      {/* Assigned To Section */}
                      {t.support_engineer && (
                        <>
                          <div>
                            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                              Assigned To
                            </label>
                            <div className="mt-2 p-3 bg-white rounded-lg border border-slate-200 flex items-center gap-3">
                              <User className="w-5 h-5 text-blue-600" />
                              <p className="text-sm font-semibold text-slate-900">
                                {t.support_engineer.user?.name || "Unknown"}
                              </p>
                            </div>
                          </div>

                          {/* Assigned Engineer Email */}
                          {t.support_engineer.user?.email && (
                            <div>
                              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                                Email
                              </label>
                              <div className="mt-2 p-2.5 bg-white rounded-lg border border-slate-200 flex items-center gap-2">
                                <Mail className="w-4 h-4 text-slate-500" />
                                <a
                                  href={`mailto:${t.support_engineer.user.email}`}
                                  className="text-sm text-blue-600 hover:text-blue-700 truncate"
                                >
                                  {t.support_engineer.user.email}
                                </a>
                              </div>
                            </div>
                          )}

                          {/* Assigned Engineer Phone */}
                          {t.support_engineer.phone && (
                            <div>
                              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                                Phone
                              </label>
                              <div className="mt-2 p-2.5 bg-white rounded-lg border border-slate-200 flex items-center gap-2">
                                <Phone className="w-4 h-4 text-slate-500" />
                                <a
                                  href={`tel:${t.support_engineer.phone}`}
                                  className="text-sm font-semibold text-slate-900 hover:text-blue-600"
                                >
                                  {t.support_engineer.phone}
                                </a>
                              </div>
                            </div>
                          )}
                        </>
                      )}

                      {/* Priority */}
                      {t.priority && (
                        <div>
                          <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                            Priority
                          </label>
                          <div className="mt-2">
                            <span className={`inline-block px-3 py-1.5 rounded-lg font-semibold text-sm ${
                              t.priority === 'High' ? 'bg-red-100 text-red-700' :
                              t.priority === 'Medium' ? 'bg-orange-100 text-orange-700' :
                              'bg-green-100 text-green-700'
                            }`}>
                              {t.priority}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* SLA Duration */}
                      {t.priority && (
                        <div>
                          <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                            SLA Duration
                          </label>
                          <div className="mt-2">
                            <span className="inline-block px-3 py-1.5 rounded-lg font-semibold text-sm bg-green-100 text-green-700">
                              {calculateSLAHours(t.priority) / 24} days
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Category */}
                      {t.category && (
                        <div>
                          <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                            Category
                          </label>
                          <p className="text-sm text-slate-700 mt-2 p-2.5 bg-white rounded-lg border border-slate-200">
                            {t.category}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row gap-3">
                      <button
                        onClick={() => setExpandedId(null)}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-slate-200 text-slate-700 font-semibold rounded-lg hover:bg-slate-300 transition-colors duration-200 text-sm"
                      >
                        <X className="w-4 h-4" />
                        Close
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
