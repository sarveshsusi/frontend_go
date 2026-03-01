import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getTicketById } from "../api/ticket.api";
import { useToast } from "../components/toast/usetoast";
import { ArrowLeft, Calendar, User, Mail, Phone, AlertCircle, CheckCircle, Clock } from "lucide-react";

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

function TicketDetailsSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 sm:py-8 md:px-8 md:py-10 pb-24 lg:pb-10">
      <div className="max-w-5xl mx-auto">
        {/* Back button skeleton */}
        <div className="h-10 w-32 bg-slate-200 rounded-lg animate-pulse mb-6" />
        
        {/* Main card skeleton */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Header */}
          <div className="p-6 border-b border-slate-200">
            <div className="flex items-start justify-between mb-4">
              <div className="space-y-2">
                <div className="h-7 w-64 bg-slate-200 rounded animate-pulse" />
                <div className="h-5 w-40 bg-slate-200 rounded animate-pulse" />
              </div>
              <div className="h-8 w-24 bg-slate-200 rounded-full animate-pulse" />
            </div>
            <div className="h-4 w-full bg-slate-200 rounded animate-pulse mt-4" />
            <div className="h-4 w-3/4 bg-slate-200 rounded animate-pulse mt-2" />
          </div>
          
          {/* Details section */}
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="h-10 w-10 bg-slate-200 rounded-lg animate-pulse" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-20 bg-slate-200 rounded animate-pulse" />
                    <div className="h-5 w-32 bg-slate-200 rounded animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CustomerTicketDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;

    getTicketById(id)
      .then((res) => {
        setTicket(res.data);
      })
      .catch(() => {
        showToast("Failed to load ticket details", "error");
        navigate("/tickets");
      })
      .finally(() => setLoading(false));
  }, [id, navigate, showToast]);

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

  const getStatusIcon = (status) => {
    if (status?.toLowerCase() === "closed" || status?.toLowerCase() === "resolved") {
      return <CheckCircle className="w-5 h-5 text-green-600" />;
    }
    return <Clock className="w-5 h-5 text-blue-600" />;
  };

  if (loading) {
    return <TicketDetailsSkeleton />;
  }

  if (!ticket) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-6 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <p className="text-slate-600 text-base">Ticket not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 sm:py-8 md:px-8 md:py-10">
      <div className="max-w-4xl mx-auto">
        {/* Header with Back Button */}
        <div className="mb-8">
          <button
            onClick={() => navigate("/tickets")}
            className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 font-semibold mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Tickets
          </button>

          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-2">
                {ticket.title}
              </h1>
              <p className="text-slate-600">
                ID: <span className="font-mono text-sm font-semibold">{ticket.id}</span>
              </p>
            </div>

            {/* Status Badge */}
            <div className="shrink-0">
              <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm ${getStatusColor(ticket.status)}`}>
                <span className={`w-2 h-2 rounded-full ${getStatusDot(ticket.status)}`}></span>
                {ticket.status || "N/A"}
              </span>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Main Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Description */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8">
              <h2 className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-4">
                Description
              </h2>
              <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">
                {ticket.description || "No description provided"}
              </p>
            </div>

            {/* Status Timeline */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8">
              <h2 className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-4">
                Status Timeline
              </h2>

              <div className="space-y-3">
                {/* Created */}
                <div className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-3 h-3 rounded-full bg-blue-600"></div>
                    <div className="w-0.5 h-12 bg-blue-200"></div>
                  </div>
                  <div className="pb-4">
                    <p className="font-semibold text-slate-900">Created</p>
                    <p className="text-sm text-slate-600">
                      {ticket.created_at
                        ? new Date(ticket.created_at).toLocaleDateString('en-IN', {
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

                {/* Updated */}
                {ticket.updated_at && (
                  <div className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="w-3 h-3 rounded-full bg-slate-400"></div>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">Last Updated</p>
                      <p className="text-sm text-slate-600">
                        {new Date(ticket.updated_at).toLocaleDateString('en-IN', {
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
              </div>
            </div>

            {/* Additional Details */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8">
              <h2 className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-4">
                Ticket Details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {/* Priority */}
                {ticket.priority && (
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                      Priority
                    </label>
                    <div className="mt-2">
                      <span className={`inline-block px-3 py-1.5 rounded-lg font-semibold text-sm ${
                        ticket.priority === 'High' ? 'bg-red-100 text-red-700' :
                        ticket.priority === 'Medium' ? 'bg-orange-100 text-orange-700' :
                        'bg-green-100 text-green-700'
                      }`}>
                        {ticket.priority}
                      </span>
                    </div>
                  </div>
                )}

                {/* SLA Duration */}
                {ticket.priority && (
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                      SLA Duration
                    </label>
                    <div className="mt-2">
                      <span className="inline-block px-3 py-1.5 rounded-lg font-semibold text-sm bg-green-100 text-green-700">
                        {calculateSLAHours(ticket.priority) / 24} days
                      </span>
                    </div>
                  </div>
                )}

                {/* Category */}
                {ticket.category && (
                  <div>
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                      Category
                    </label>
                    <p className="text-sm text-slate-700 mt-2">
                      {ticket.category}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column - Assigned Engineer & Status */}
          <div className="space-y-6">
            {/* Assigned Engineer Card */}
            {ticket.support_engineer ? (
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl border border-blue-200 shadow-sm p-6">
                <h2 className="text-sm font-bold text-blue-900 uppercase tracking-widest mb-4">
                  Assigned Engineer
                </h2>

                <div className="space-y-4">
                  {/* Name */}
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <User className="w-5 h-5 text-blue-600" />
                      <p className="text-xs font-bold text-blue-700 uppercase">Name</p>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 ml-8">
                      {ticket.support_engineer.user?.name || "Unknown"}
                    </p>
                  </div>

                  {/* Email */}
                  {ticket.support_engineer.user?.email && (
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <Mail className="w-5 h-5 text-blue-600" />
                        <p className="text-xs font-bold text-blue-700 uppercase">Email</p>
                      </div>
                      <a
                        href={`mailto:${ticket.support_engineer.user.email}`}
                        className="text-sm text-blue-600 hover:text-blue-700 font-medium ml-8 truncate break-words"
                      >
                        {ticket.support_engineer.user.email}
                      </a>
                    </div>
                  )}

                  {/* Phone */}
                  {ticket.support_engineer.phone && (
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <Phone className="w-5 h-5 text-blue-600" />
                        <p className="text-xs font-bold text-blue-700 uppercase">Phone</p>
                      </div>
                      <a
                        href={`tel:${ticket.support_engineer.phone}`}
                        className="text-sm font-semibold text-slate-900 ml-8 hover:text-blue-600"
                      >
                        {ticket.support_engineer.phone}
                      </a>
                    </div>
                  )}

                  {/* Designation */}
                  {ticket.support_engineer.designation && (
                    <div className="pt-3 border-t border-blue-200">
                      <p className="text-xs font-bold text-blue-700 uppercase mb-2">Designation</p>
                      <p className="text-sm text-slate-900">
                        {ticket.support_engineer.designation}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-slate-50 rounded-xl border border-slate-200 p-6 text-center">
                <AlertCircle className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm text-slate-600">Not yet assigned to an engineer</p>
              </div>
            )}

            {/* Status Summary Card */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <h2 className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-4">
                Current Status
              </h2>

              <div className="flex items-center gap-3 mb-4 p-3 bg-slate-50 rounded-lg">
                {getStatusIcon(ticket.status)}
                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase">Status</p>
                  <p className="text-sm font-semibold text-slate-900">{ticket.status || "N/A"}</p>
                </div>
              </div>

              {/* Status Description */}
              <div className="text-xs text-slate-600 space-y-2">
                {ticket.status?.toLowerCase() === 'open' && (
                  <p>Your ticket has been created and is waiting for assignment.</p>
                )}
                {ticket.status?.toLowerCase() === 'assigned' && (
                  <p>Your ticket has been assigned to an engineer.</p>
                )}
                {ticket.status?.toLowerCase() === 'in_progress' && (
                  <p>Your ticket is being worked on by the assigned engineer.</p>
                )}
                {(ticket.status?.toLowerCase() === 'closed' || ticket.status?.toLowerCase() === 'resolved') && (
                  <p>Your ticket has been resolved. Thank you for using our service!</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
