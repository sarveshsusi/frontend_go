import { useEffect, useState, useMemo, useCallback } from "react";
import { getSupportTickets } from "../api/ticket.api";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  FileText,
  Download,
  Filter,
  Calendar,
  Building2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertCircle,
  Search,
  BarChart3,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";
import { useToast } from "../components/toast/usetoast";

/* ======================================================
   CUSTOM HOOK: useIsMobile
====================================================== */
// Removed: this hook is not used in the component

/* ======================================================
   STATUS & PRIORITY COLORS
====================================================== */
const STATUS_COLORS = {
  Open: "bg-yellow-100 text-yellow-800 border-yellow-300",
  Assigned: "bg-blue-100 text-blue-800 border-blue-300",
  InProgress: "bg-purple-100 text-purple-800 border-purple-300",
  Closed: "bg-green-100 text-green-800 border-green-300",
  Escalated: "bg-red-100 text-red-800 border-red-300",
};

const PRIORITY_COLORS = {
  Low: "bg-green-100 text-green-800 border-green-300",
  Standard: "bg-yellow-100 text-yellow-800 border-yellow-300",
  Critical: "bg-red-100 text-red-800 border-red-300",
};

/* ======================================================
   HELPER FUNCTIONS
====================================================== */
// Shorten ticket ID to show only first 8 and last 4 characters
const shortenTicketId = (id) => {
  if (!id) return "N/A";
  const idStr = String(id);
  if (idStr.length <= 12) return idStr;
  return `${idStr.substring(0, 8)}...${idStr.substring(idStr.length - 4)}`;
};

// Calculate SLA hours based on priority
// Low: 10 days, Standard: 5 days, Critical: 2 days
const calculateSLAHours = (priority) => {
  const slaMap = {
    "Low": 10 * 24,      // 10 days = 240 hours
    "Standard": 5 * 24,  // 5 days = 120 hours
    "Critical": 2 * 24,  // 2 days = 48 hours
  };
  return slaMap[priority] || 240; // Default to 10 days (240 hours)
};

// Get SLA status color and text
const getSLAStatus = (createdAt, priority) => {
  const slaHours = calculateSLAHours(priority);
  const ticketCreatedTime = new Date(createdAt).getTime();
  const currentTime = new Date().getTime();
  const elapsedHours = (currentTime - ticketCreatedTime) / (1000 * 60 * 60);
  const remainingHours = slaHours - elapsedHours;
  const percentageUsed = (elapsedHours / slaHours) * 100;

  if (remainingHours <= 0) {
    return { status: "Breached", color: "bg-red-100 text-red-800", remaining: 0, percentage: 100 };
  } else if (remainingHours <= slaHours * 0.25) {
    return { status: "Critical", color: "bg-orange-100 text-orange-800", remaining: Math.ceil(remainingHours), percentage: percentageUsed };
  } else if (remainingHours <= slaHours * 0.5) {
    return { status: "Warning", color: "bg-yellow-100 text-yellow-800", remaining: Math.ceil(remainingHours), percentage: percentageUsed };
  } else {
    return { status: "On Track", color: "bg-green-100 text-green-800", remaining: Math.ceil(remainingHours), percentage: percentageUsed };
  }
};

/* ======================================================
   SKELETON LOADER
====================================================== */
function ReportSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="space-y-2">
          <div className="h-8 bg-gray-300 rounded w-48 animate-pulse" />
          <div className="h-4 bg-gray-300 rounded w-96 animate-pulse" />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white rounded-lg p-4 shadow-sm">
              <div className="h-4 bg-gray-300 rounded w-20 mb-2 animate-pulse" />
              <div className="h-8 bg-gray-300 rounded w-16 animate-pulse" />
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg p-4 shadow-sm space-y-3">
          <div className="h-10 bg-gray-300 rounded animate-pulse" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-10 bg-gray-300 rounded animate-pulse" />
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-200">
            <div className="h-6 bg-gray-300 rounded w-32 animate-pulse" />
          </div>
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="p-4 border-b border-gray-200 space-y-2">
              <div className="h-4 bg-gray-300 rounded animate-pulse" />
              <div className="h-4 bg-gray-300 rounded w-3/4 animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ======================================================
   MAIN COMPONENT
====================================================== */
export default function SupportReports() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const { showToast } = useToast();

  // Fetch tickets
  useEffect(() => {
    const fetchTickets = async () => {
      try {
        setLoading(true);
        const response = await getSupportTickets();
        console.log("Support Tickets Response:", response.data);
        const ticketsData = Array.isArray(response.data) ? response.data : [];
        setTickets(ticketsData);
      } catch (error) {
        console.error("Error fetching tickets:", error);
        showToast("Failed to load support reports", "error");
        setTickets([]);
      } finally {
        setLoading(false);
      }
    };

    fetchTickets();
  }, [showToast]);

  // Filter logic
  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      // Search filter
      const searchMatch =
        ticket.ticket_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ticket.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ticket.customer?.name?.toLowerCase().includes(searchTerm.toLowerCase());

      // Status filter
      const statusMatch = statusFilter === "all" || ticket.status === statusFilter;

      // Priority filter
      const priorityMatch = priorityFilter === "all" || ticket.priority === priorityFilter;

      // Date filter
      let dateMatch = true;
      if (dateFilter !== "all") {
        const ticketDate = new Date(ticket.created_at);
        const today = new Date();
        const sevenDaysAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

        if (dateFilter === "7days") {
          dateMatch = ticketDate >= sevenDaysAgo;
        } else if (dateFilter === "30days") {
          dateMatch = ticketDate >= thirtyDaysAgo;
        }
      }

      return searchMatch && statusMatch && priorityMatch && dateMatch;
    });
  }, [tickets, searchTerm, statusFilter, priorityFilter, dateFilter]);

  // Pagination
  const totalPages = Math.ceil(filteredTickets.length / itemsPerPage);
  const paginatedTickets = filteredTickets.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, priorityFilter, dateFilter]);

  // Statistics
  const stats = useMemo(() => {
    return {
      total: tickets.length,
      open: tickets.filter((t) => t.status === "Open").length,
      inProgress: tickets.filter((t) => t.status === "InProgress").length,
      closed: tickets.filter((t) => t.status === "Closed").length,
      avgResolutionTime: Math.round(
        tickets.reduce((acc, t) => {
          if (t.status === "Closed" && t.closed_at) {
            const resolution = new Date(t.closed_at) - new Date(t.created_at);
            return acc + resolution / (1000 * 60 * 60); // Convert to hours
          }
          return acc;
        }, 0) / Math.max(tickets.filter((t) => t.status === "Closed").length, 1)
      ),
    };
  }, [tickets]);

  // Export to PDF
  const handleExportPDF = useCallback(() => {
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      // Title
      doc.setFontSize(18);
      doc.text("Support Reports", 14, 15);

      // Date
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 22);

      // Statistics
      doc.setFontSize(12);
      doc.text("Summary Statistics", 14, 30);
      doc.setFontSize(10);
      doc.text(`Total Tickets: ${stats.total}`, 14, 37);
      doc.text(`Open: ${stats.open}`, 14, 43);
      doc.text(`In Progress: ${stats.inProgress}`, 14, 49);
      doc.text(`Closed: ${stats.closed}`, 14, 55);
      doc.text(`Avg Resolution Time: ${stats.avgResolutionTime.toFixed(2)} hours`, 14, 61);

      // Table
      const tableData = filteredTickets.map((ticket) => [
        shortenTicketId(ticket.id) || "N/A",
        ticket.title || "N/A",
        ticket.customer?.name || ticket.customer || "N/A",
        ticket.status || "N/A",
        ticket.priority || "N/A",
        new Date(ticket.created_at).toLocaleDateString(),
      ]);

      autoTable(doc, {
        head: [["Ticket #", "Title", "Customer", "Status", "Priority", "Created"]],
        body: tableData,
        startY: 70,
        margin: { left: 10, right: 10 },
        didDrawPage: () => {
          const pageCount = doc.internal.pages.length - 1;
          if (pageCount > 0) {
            doc.setFontSize(8);
            doc.text(
              `Page ${pageCount + 1} of ${doc.internal.pages.length - 1}`,
              pageWidth / 2,
              pageHeight - 10,
              { align: "center" }
            );
          }
        },
      });

      doc.save("support-reports.pdf");
      showToast("Report exported successfully", "success");
    } catch (error) {
      console.error("Error exporting PDF:", error);
      showToast("Failed to export report", "error");
    }
  }, [filteredTickets, stats, showToast]);

  if (loading) return <ReportSkeleton />;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 py-3 sm:py-4 md:py-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4 sm:mb-5">
          <div className="flex-1">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900">Support Reports</h1>
            <p className="text-xs sm:text-sm text-gray-600 mt-0.5 sm:mt-1">Track and analyze support tickets and assignments</p>
          </div>
          <button
            onClick={handleExportPDF}
            className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white px-3 sm:px-5 py-2 sm:py-2.5 rounded-lg flex items-center justify-center sm:justify-start gap-2 transition duration-200 font-medium text-xs sm:text-sm"
          >
            <Download size={16} className="sm:block" />
            <span>Export PDF</span>
          </button>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 sm:gap-3 md:gap-4 mb-5 sm:mb-6">
          <div className="bg-white rounded-lg p-3 sm:p-4 shadow-sm border-l-4 border-blue-600 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-xs text-gray-600 font-medium truncate uppercase tracking-wider">Total Tickets</p>
                <p className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1">{stats.total}</p>
              </div>
              <FileText className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600 opacity-20 shrink-0 ml-2" />
            </div>
          </div>

          <div className="bg-white rounded-lg p-3 sm:p-4 shadow-sm border-l-4 border-yellow-600 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-xs text-gray-600 font-medium truncate uppercase tracking-wider">Open</p>
                <p className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1">{stats.open}</p>
              </div>
              <AlertCircle className="h-6 w-6 sm:h-8 sm:w-8 text-yellow-600 opacity-20 shrink-0 ml-2" />
            </div>
          </div>

          <div className="bg-white rounded-lg p-3 sm:p-4 shadow-sm border-l-4 border-purple-600 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-xs text-gray-600 font-medium truncate uppercase tracking-wider">In Progress</p>
                <p className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1">{stats.inProgress}</p>
              </div>
              <Clock className="h-6 w-6 sm:h-8 sm:w-8 text-purple-600 opacity-20 shrink-0 ml-2" />
            </div>
          </div>

          <div className="bg-white rounded-lg p-3 sm:p-4 shadow-sm border-l-4 border-green-600 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-xs text-gray-600 font-medium truncate uppercase tracking-wider">Closed</p>
                <p className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1">{stats.closed}</p>
              </div>
              <CheckCircle className="h-6 w-6 sm:h-8 sm:w-8 text-green-600 opacity-20 shrink-0 ml-2" />
            </div>
          </div>

          <div className="bg-white rounded-lg p-3 sm:p-4 shadow-sm border-l-4 border-indigo-600 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-xs text-gray-600 font-medium truncate uppercase tracking-wider">Avg Resolution</p>
                <p className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1">{stats.avgResolutionTime.toFixed(0)}h</p>
              </div>
              <TrendingUp className="h-6 w-6 sm:h-8 sm:w-8 text-indigo-600 opacity-20 shrink-0 ml-2" />
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg p-2.5 sm:p-3 md:p-4 shadow-sm border border-gray-300 mb-5 sm:mb-6">
          {/* Search */}
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by ticket #, title, or customer..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 sm:py-2.5 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Filter Controls */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Status</option>
              <option value="Open">Open</option>
              <option value="Assigned">Assigned</option>
              <option value="InProgress">In Progress</option>
              <option value="Closed">Closed</option>
              <option value="Escalated">Escalated</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Priority</option>
              <option value="Low">Low</option>
              <option value="Standard">Standard</option>
              <option value="Critical">Critical</option>
            </select>

            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Time</option>
              <option value="7days">Last 7 Days</option>
              <option value="30days">Last 30 Days</option>
            </select>

            <button
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("all");
                setPriorityFilter("all");
                setDateFilter("all");
              }}
              className="px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm bg-gray-100 hover:bg-gray-200 text-gray-900 rounded-lg transition-colors font-medium"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Tickets Cards View */}
        {filteredTickets.length === 0 ? (
          <div className="bg-white rounded-lg p-6 sm:p-8 text-center shadow-sm">
            <AlertTriangle className="h-10 w-10 sm:h-12 sm:w-12 text-gray-300 mx-auto mb-3 sm:mb-4" />
            <p className="text-sm sm:text-base text-gray-600 font-medium">No tickets found</p>
          </div>
        ) : (
          <div>
            {/* Cards View */}
            <div className="space-y-4 mb-5 sm:mb-6">
              {paginatedTickets.map((ticket) => (
                <div key={ticket.id} className="bg-white rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                  {/* Card Header */}
                  <div className="bg-linear-to-r from-blue-50 to-blue-100 p-2.5 sm:p-3 md:p-4 border-l-4 border-blue-600">
                    <div className="flex flex-col sm:flex-row justify-between items-start gap-2 sm:gap-3 mb-2 sm:mb-3">
                      <div className="flex-1 min-w-0">
                        <h2 className="text-base sm:text-lg md:text-xl font-bold text-gray-900 word-wrap">
                          {shortenTicketId(ticket.id)} - {ticket.title || 'N/A'}
                        </h2>
                        <p className="text-xs sm:text-xs text-gray-600 mt-0.5 sm:mt-1">
                          Customer: <span className="font-semibold text-gray-900">{ticket.customer?.name || ticket.customer || 'N/A'}</span>
                        </p>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold shrink-0 ${STATUS_COLORS[ticket.status] || "bg-gray-100 text-gray-800 border-gray-300"}`}>
                        {ticket.status || 'N/A'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 sm:gap-3 text-xs mb-2">
                      <div>
                        <span className="text-gray-600 text-xs font-medium">Priority:</span>
                        <span className={`inline-block ml-1.5 px-2 py-0.5 rounded-full text-xs font-semibold ${PRIORITY_COLORS[ticket.priority] || "bg-gray-100 text-gray-800"}`}>
                          {ticket.priority || 'N/A'}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-600 text-xs font-medium">Created:</span>
                        <p className="font-semibold text-gray-900">{new Date(ticket.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}</p>
                      </div>
                      {ticket.updated_at && (
                        <div>
                          <span className="text-gray-600 text-xs font-medium">Updated:</span>
                          <p className="font-semibold text-gray-900">{new Date(ticket.updated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}</p>
                        </div>
                      )}
                    </div>

                    {/* SLA Section */}
                    {(() => {
                      const slaInfo = getSLAStatus(ticket.created_at, ticket.priority);
                      const slaHours = calculateSLAHours(ticket.priority);
                      return (
                        <div className="mt-2 pt-2 border-t border-blue-200">
                          <div className="flex justify-between items-center gap-2 mb-1">
                            <span className="text-xs font-medium text-gray-600">SLA Status:</span>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${slaInfo.color}`}>
                              {slaInfo.status}
                            </span>
                          </div>
                          <div className="flex justify-between items-center gap-2 text-xs text-gray-700 mb-1">
                            <span>SLA: {slaHours / 24} days ({slaHours}h)</span>
                            <span className="font-semibold">{slaInfo.remaining}h remaining</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-1.5">
                            <div
                              className={`h-1.5 rounded-full transition-all ${
                                slaInfo.percentage >= 100
                                  ? "bg-red-500"
                                  : slaInfo.percentage >= 75
                                  ? "bg-orange-500"
                                  : slaInfo.percentage >= 50
                                  ? "bg-yellow-500"
                                  : "bg-green-500"
                              }`}
                              style={{ width: `${Math.min(slaInfo.percentage, 100)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {ticket.description && (
                    <div className="p-2.5 sm:p-3 md:p-4 border-b border-gray-200">
                      <p className="text-xs sm:text-sm text-gray-700 line-clamp-2">{ticket.description}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Details Table */}
            <div className="mt-4 sm:mt-5 md:mt-6 bg-white rounded-lg shadow-sm border border-gray-300 overflow-hidden">
              {/* Table Header */}
              <div className="px-3 py-2.5 sm:px-4 sm:py-3 border-b border-gray-300 bg-gray-50">
                <h2 className="text-xs sm:text-sm font-bold text-gray-900">Ticket Details</h2>
              </div>

              {/* Desktop Table View - Hidden on mobile */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-300">
                    <tr>
                      <th className="px-2.5 sm:px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Ticket #</th>
                      <th className="px-2.5 sm:px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Title</th>
                      <th className="px-2.5 sm:px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Customer</th>
                      <th className="px-2.5 sm:px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Status</th>
                      <th className="px-2.5 sm:px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Priority</th>
                      <th className="px-2.5 sm:px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">SLA Status</th>
                      <th className="px-2.5 sm:px-3 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-300">
                    {paginatedTickets.map((ticket) => (
                      <tr key={ticket.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-2.5 sm:px-3 py-2 text-xs font-medium text-gray-900">
                          {shortenTicketId(ticket.id)}
                        </td>
                        <td className="px-2.5 sm:px-3 py-2 text-xs text-gray-700 max-w-xs truncate">
                          {ticket.title || 'N/A'}
                        </td>
                        <td className="px-2.5 sm:px-3 py-2 text-xs text-gray-700">
                          {ticket.customer?.name || ticket.customer || 'N/A'}
                        </td>
                        <td className="px-2.5 sm:px-3 py-2 text-xs">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold border ${STATUS_COLORS[ticket.status] || "bg-gray-100 text-gray-800 border-gray-300"}`}>
                            {ticket.status || 'N/A'}
                          </span>
                        </td>
                        <td className="px-2.5 sm:px-3 py-2 text-xs">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold border ${PRIORITY_COLORS[ticket.priority] || "bg-gray-100 text-gray-800 border-gray-300"}`}>
                            {ticket.priority || 'N/A'}
                          </span>
                        </td>
                        <td className="px-2.5 sm:px-3 py-2 text-xs">
                          {(() => {
                            const slaInfo = getSLAStatus(ticket.created_at, ticket.priority);
                            return (
                              <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold border ${slaInfo.color}`}>
                                {slaInfo.status}
                              </span>
                            );
                          })()}
                        </td>
                        <td className="px-2.5 sm:px-3 py-2 text-xs text-gray-700 whitespace-nowrap">
                          {new Date(ticket.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View - Shown on mobile only */}
              <div className="sm:hidden divide-y divide-gray-300">
                {paginatedTickets.map((ticket) => (
                  <div key={ticket.id} className="px-3 py-3 hover:bg-gray-50 transition-colors">
                    <div className="mb-2">
                      <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-0.5">Ticket #</p>
                      <p className="text-xs font-semibold text-gray-900">{shortenTicketId(ticket.id)}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 mb-2">
                      <div>
                        <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-0.5">Title</p>
                        <p className="text-xs text-gray-800 line-clamp-2">{ticket.title || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-0.5">Customer</p>
                        <p className="text-xs text-gray-800">{ticket.customer?.name || ticket.customer || 'N/A'}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-0.5">Status</p>
                        <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold border ${STATUS_COLORS[ticket.status] || "bg-gray-100 text-gray-800 border-gray-300"}`}>
                          {ticket.status || 'N/A'}
                        </span>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-0.5">Priority</p>
                        <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold border ${PRIORITY_COLORS[ticket.priority] || "bg-gray-100 text-gray-800 border-gray-300"}`}>
                          {ticket.priority || 'N/A'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Pagination */}
        {filteredTickets.length > 0 && (
          <div className="mt-5 sm:mt-6 flex items-center justify-between gap-2 sm:gap-4 bg-white rounded-lg p-2.5 sm:p-3 md:p-4 shadow-sm border border-gray-300 flex-wrap">
            <div className="text-xs sm:text-sm text-gray-600">
              Showing <span className="font-semibold">{(currentPage - 1) * itemsPerPage + 1}</span> to{" "}
              <span className="font-semibold">{Math.min(currentPage * itemsPerPage, filteredTickets.length)}</span> of{" "}
              <span className="font-semibold">{filteredTickets.length}</span>
            </div>

            <div className="flex gap-1 sm:gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
              >
                ← Prev
              </button>

              <div className="hidden sm:flex gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .slice(0, 5)
                  .map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`px-2.5 py-1.5 text-xs rounded-lg transition-colors font-medium ${
                        currentPage === page
                          ? "bg-blue-600 text-white"
                          : "border border-gray-300 hover:bg-gray-100"
                      }`}
                    >
                      {page}
                    </button>
                  ))}
              </div>

              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm border border-gray-300 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
              >
                Next →
              </button>
            </div>
          </div>
        )}

        {/* AMC Details Section - REMOVED */}
      </div>
    </div>
  );
}
