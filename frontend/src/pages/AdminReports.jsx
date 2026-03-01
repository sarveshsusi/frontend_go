import { useEffect, useState, useMemo, useCallback } from "react";
import { getAdminTickets } from "../api/ticket.api";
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
} from "lucide-react";
import { SkeletonReportsPage } from "../components/skeleton/Skeleton";

/* ======================================================
   PERFORMANCE OPTIMIZATION: Index Cache for Large Datasets
====================================================== */
class TicketIndex {
  constructor(tickets) {
    this.tickets = tickets;
    this.companyMap = new Map(); // company name -> tickets
    this.statusMap = new Map();  // status -> tickets
    this.dateIndex = []; // sorted by created_at
    this.buildIndex();
  }

  buildIndex() {
    this.companyMap.clear();
    this.statusMap.clear();
    this.dateIndex = [...this.tickets].sort((a, b) => 
      new Date(a.created_at) - new Date(b.created_at)
    );

    for (const ticket of this.tickets) {
      // Index by company
      const company = (ticket.customer?.company?.name || ticket.company_name || "N/A").trim().toLowerCase();
      if (!this.companyMap.has(company)) {
        this.companyMap.set(company, []);
      }
      this.companyMap.get(company).push(ticket);

      // Index by status
      const status = (ticket.status || "N/A").trim();
      if (!this.statusMap.has(status)) {
        this.statusMap.set(status, []);
      }
      this.statusMap.get(status).push(ticket);
    }
  }

  filterByCompany(company) {
    if (!company) return this.tickets;
    const key = company.trim().toLowerCase();
    return this.companyMap.get(key) || [];
  }

  filterByStatus(status) {
    if (!status) return this.tickets;
    return this.statusMap.get(status.trim()) || [];
  }

  filterByDateRange(startDate, endDate) {
    if (!startDate && !endDate) return this.tickets;

    let startTime = null;
    let endTime = null;

    if (startDate) {
      startTime = new Date(startDate);
      startTime.setHours(0, 0, 0, 0);
    }

    if (endDate) {
      endTime = new Date(endDate);
      endTime.setHours(23, 59, 59, 999);
    }

    return this.dateIndex.filter((ticket) => {
      try {
        const ticketDate = new Date(ticket.created_at);
        if (startTime && ticketDate < startTime) return false;
        if (endTime && ticketDate > endTime) return false;
        return true;
      } catch {
        return false;
      }
    });
  }
}

/* ======================================================
   CUSTOM HOOK: useIsMobile
====================================================== */
const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.matchMedia("(max-width: 768px)").matches : false
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 768px)");

    const handleChange = (e) => setIsMobile(e.matches);
    mediaQuery.addEventListener("change", handleChange);
    
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  return isMobile;
};

/* ======================================================
   STATUS & PRIORITY COLORS (matching AdminTicketAssignment)
====================================================== */
const STATUS_COLORS = {
  Open: "bg-yellow-100 text-yellow-800 border-yellow-300",
  Assigned: "bg-blue-100 text-blue-800 border-blue-300",
  InProgress: "bg-purple-100 text-purple-800 border-purple-300",
  Closed: "bg-green-100 text-green-800 border-green-300",
  Escalated: "bg-red-100 text-red-800 border-red-300",
};

const PRIORITY_COLORS = {
  Low: "bg-slate-100 text-slate-800",
  Standard: "bg-blue-100 text-blue-800",
  Critical: "bg-red-100 text-red-800",
};

/* ======================================================
   ADMIN REPORTS PAGE
====================================================== */
export default function AdminReports() {
  // Data state
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filter state
  const [selectedCompany, setSelectedCompany] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Pagination state - increased for large datasets
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);

  // PDF generation state
  const [generating, setGenerating] = useState(false);

  // Media query hook for responsive rendering
  const isMobile = useIsMobile();

  /* =========================
     FETCH TICKETS
  ========================= */
  useEffect(() => {
    const fetchTickets = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await getAdminTickets();
        const data = Array.isArray(response.data) ? response.data : [];
        setTickets(data);
      } catch {
        setError("Failed to load tickets. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchTickets();
  }, []);

  /* =========================
     HELPER FUNCTIONS (MEMOIZED)
  ========================= */
  const getCompanyName = useCallback((ticket) => {
    return ticket.customer?.company?.name || ticket.company_name || "N/A";
  }, []);

  const getCustomerName = useCallback((ticket) => {
    // Try to get contact_person first, then customer name
    return (
      ticket.customer?.contact_person || 
      ticket.customer?.name || 
      ticket.customer_name || 
      "N/A"
    );
  }, []);

  const getAssignedTo = useCallback((ticket) => {
    return (
      ticket.support_engineer?.name ||
      ticket.support_engineer?.user?.name ||
      ticket.assigned_engineer?.name ||
      "Unassigned"
    );
  }, []);

  const getTicketId = useCallback((ticket) => {
    const fullId = ticket.ticket_id || ticket.id || "N/A";
    if (typeof fullId === "string" && fullId.length > 8) {
      return fullId.substring(0, 8);
    }
    return fullId;
  }, []);

  const formatDate = useCallback((dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }, []);

  /* =========================
     EXTRACT UNIQUE COMPANIES (MEMOIZED)
  ========================= */
  const uniqueCompanies = useMemo(() => {
    const companies = new Set();
    
    if (!tickets || tickets.length === 0) {
      return [];
    }

    for (const ticket of tickets) {
      const name = (getCompanyName(ticket) || "").trim();
      if (name && name !== "N/A" && name !== "") {
        companies.add(name);
      }
    }
    
    return Array.from(companies).sort();
  }, [tickets, getCompanyName]);

  /* =========================
     TICKET INDEX (FOR LARGE DATASETS - 100+ tickets)
  ========================= */
  const ticketIndex = useMemo(() => {
    return new TicketIndex(tickets);
  }, [tickets]);

  /* =========================
     FILTERED TICKETS (OPTIMIZED WITH INDEX)
  ========================= */
  const filteredTickets = useMemo(() => {
    if (!tickets || tickets.length === 0) return [];

    // Start with all tickets
    let results = tickets;

    // Apply company filter using index (O(1) lookup + O(n) intersection)
    if (selectedCompany && selectedCompany !== "") {
      results = ticketIndex.filterByCompany(selectedCompany);
    }

    // Apply status filter using index
    if (selectedStatus && selectedStatus !== "") {
      const statusFiltered = ticketIndex.filterByStatus(selectedStatus);
      // Intersection: keep only tickets that match both filters
      results = results.filter(t => statusFiltered.includes(t));
    }

    // Apply date range filter using sorted index
    if (startDate || endDate) {
      const dateFiltered = ticketIndex.filterByDateRange(startDate, endDate);
      // Intersection with date filter
      results = results.filter(t => dateFiltered.includes(t));
    }

    return results;
  }, [tickets, ticketIndex, selectedCompany, selectedStatus, startDate, endDate]);

  /* =========================
     PAGINATED TICKETS
  ========================= */
  const paginatedTickets = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredTickets.slice(startIndex, endIndex);
  }, [filteredTickets, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(filteredTickets.length / itemsPerPage);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCompany, selectedStatus, startDate, endDate]);

  /* =========================
     PAGINATION HANDLERS
  ========================= */
  const handlePreviousPage = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1));
  };

  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(prev + 1, totalPages));
  };

  const handlePageClick = (page) => {
    setCurrentPage(page);
  };

  /* =========================
     PDF GENERATION
  ========================= */
  const generatePDF = async () => {
    if (filteredTickets.length === 0) return;

    setGenerating(true);

    try {
      // Use setTimeout to allow UI to update before heavy computation
      await new Promise(resolve => setTimeout(resolve, 0));

      const doc = new jsPDF();
      const companyTitle = selectedCompany || "All Companies";

      // Header
      doc.setFontSize(20);
      doc.setTextColor(31, 41, 55);
      doc.text("Ticket Report", 14, 20);

      // Company & Date Info
      doc.setFontSize(12);
      doc.setTextColor(107, 114, 128);
      doc.text(`Company: ${companyTitle}`, 14, 30);
      doc.text(`Generated: ${new Date().toLocaleDateString("en-IN")}`, 14, 37);

      if (startDate || endDate) {
        const dateRange = `Date Range: ${startDate || "Start"} to ${endDate || "Present"}`;
        doc.text(dateRange, 14, 44);
      }

      // Table data - use ALL filtered tickets, not just current page
      const tableData = filteredTickets.map((ticket) => [
        getTicketId(ticket),
        ticket.title || "N/A",
        getCustomerName(ticket),
        getCompanyName(ticket),
        getAssignedTo(ticket),
        ticket.status || "N/A",
        ticket.priority || "N/A",
        formatDate(ticket.created_at),
        ticket.closed_at ? formatDate(ticket.closed_at) : "-",
      ]);

      // Generate table
      autoTable(doc, {
        startY: startDate || endDate ? 52 : 45,
        head: [
          [
            "Ticket ID",
            "Title",
            "Customer",
            "Company",
            "Assigned To",
            "Status",
            "Priority",
            "Created Date",
            "Closed Date",
          ],
        ],
        body: tableData,
        styles: {
          fontSize: 8,
          cellPadding: 3,
        },
        headStyles: {
          fillColor: [37, 99, 235],
          textColor: [255, 255, 255],
          fontStyle: "bold",
        },
        alternateRowStyles: {
          fillColor: [249, 250, 251],
        },
        columnStyles: {
          0: { cellWidth: 18 },
          1: { cellWidth: 30 },
          2: { cellWidth: 22 },
          3: { cellWidth: 22 },
          4: { cellWidth: 22 },
          5: { cellWidth: 16 },
          6: { cellWidth: 16 },
          7: { cellWidth: 20 },
          8: { cellWidth: 20 },
        },
      });

      // Footer
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(156, 163, 175);
        doc.text(
          `Page ${i} of ${pageCount}`,
          doc.internal.pageSize.getWidth() / 2,
          doc.internal.pageSize.getHeight() - 10,
          { align: "center" }
        );
      }

      // Save PDF
      const fileName = `Ticket_Report_${companyTitle.replace(/\s+/g, "_")}_${new Date().toISOString().split("T")[0]}.pdf`;
      doc.save(fileName);
    } catch {
      // Error handling - user can see the button is no longer loading
    } finally {
      setGenerating(false);
    }
  };

  /* =========================
     CLEAR FILTERS
  ========================= */
  const clearFilters = () => {
    setSelectedCompany("");
    setSelectedStatus("");
    setStartDate("");
    setEndDate("");
  };

  const hasActiveFilters = selectedCompany || selectedStatus || startDate || endDate;

  /* =========================
     LOADING STATE
  ========================= */
  if (loading) {
    return <SkeletonReportsPage />;
  }

  /* =========================
     ERROR STATE
  ========================= */
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto" />
          <p className="mt-4 text-red-600">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  /* =========================
     RENDER PAGE NUMBERS
  ========================= */
  const renderPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;

    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <button
          key={i}
          onClick={() => handlePageClick(i)}
          className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
            i === currentPage
              ? "bg-blue-600 text-white"
              : "bg-white text-gray-700 hover:bg-gray-100 border border-gray-300"
          }`}
        >
          {i}
        </button>
      );
    }

    return pages;
  };

  /* =========================
     MAIN RENDER
  ========================= */
  return (
    <div className="min-h-screen bg-gray-50 w-full overflow-x-hidden">
      <div className="w-full px-2 sm:px-4 md:px-6 py-4 md:py-6">
        {/* HEADER */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6 w-full">
          <div className="flex-1 min-w-0">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 flex items-center gap-2 truncate">
              <FileText className="h-5 sm:h-6 md:h-8 w-5 sm:w-6 md:w-8 text-blue-600 shrink-0" />
              <span className="truncate">Reports</span>
            </h1>
            <p className="text-xs sm:text-sm md:text-base text-gray-600 mt-1">
              Generate and download ticket reports
            </p>
          </div>

          <button
            onClick={generatePDF}
            disabled={generating || filteredTickets.length === 0}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white px-3 sm:px-5 py-2 rounded-lg font-semibold transition-all shadow-lg hover:shadow-xl text-xs sm:text-sm whitespace-nowrap shrink-0"
          >
            {generating ? (
              <Loader2 className="h-3 sm:h-4 w-3 sm:w-4 animate-spin" />
            ) : (
              <Download className="h-3 sm:h-4 w-3 sm:w-4" />
            )}
            <span className="hidden sm:inline">{generating ? "Generating..." : "Download PDF"}</span>
            <span className="sm:hidden text-xs">{generating ? "..." : "PDF"}</span>
          </button>
        </div>

        {/* FILTERS */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-3 sm:p-4 md:p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="h-4 w-4 sm:h-5 sm:w-5 text-gray-600" />
            <h2 className="text-sm sm:text-base md:text-lg font-semibold text-gray-900">Filters</h2>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="ml-auto text-xs sm:text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                Clear All
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 md:gap-4">
            {/* Company Filter */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">
                <Building2 className="inline h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                Company
              </label>
              <select
                value={selectedCompany}
                onChange={(e) => setSelectedCompany(e.target.value)}
                className="w-full px-2 sm:px-3 py-1.5 sm:py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white text-xs sm:text-sm"
              >
                <option value="">All Companies</option>
                {uniqueCompanies.map((company) => (
                  <option key={company} value={company}>
                    {company}
                  </option>
                ))}
              </select>
            </div>

            {/* Status Filter */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">
                <Search className="inline h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                Status
              </label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full px-2 sm:px-3 py-1.5 sm:py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white text-xs sm:text-sm"
              >
                <option value="">All Statuses</option>
                <option value="Open">Open</option>
                <option value="Assigned">Assigned</option>
                <option value="In Progress">In Progress</option>
                <option value="Closed">Closed</option>
                <option value="Escalated">Escalated</option>
              </select>
            </div>

            {/* Start Date */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">
                <Calendar className="inline h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                From Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-2 sm:px-3 py-1.5 sm:py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs sm:text-sm"
              />
            </div>

            {/* End Date */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">
                <Calendar className="inline h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                To Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-2 sm:px-3 py-1.5 sm:py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-xs sm:text-sm"
              />
            </div>
          </div>
        </div>

        {/* RESULTS SUMMARY */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-xs sm:text-sm text-gray-600">
            Showing{" "}
            <span className="font-semibold text-gray-900">
              {paginatedTickets.length}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-gray-900">
              {filteredTickets.length}
            </span>{" "}
            tickets
            {hasActiveFilters && " (filtered)"}
          </p>
        </div>

        {/* NO TICKETS MESSAGE */}
        {filteredTickets.length === 0 && (
          <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-6 sm:p-8 text-center">
            <AlertCircle className="h-8 sm:h-12 w-8 sm:w-12 text-gray-400 mx-auto mb-3 sm:mb-4" />
            <p className="text-sm sm:text-base text-gray-600">No tickets found</p>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Try adjusting your filters
            </p>
          </div>
        )}

        {/* MOBILE CARD VIEW - Only rendered on mobile */}
        {filteredTickets.length > 0 && isMobile && (
          <div className="space-y-3">
            {paginatedTickets.map((ticket) => (
              <div
                key={ticket.id}
                className="bg-white border border-slate-200 rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                {/* Card Header: Ticket ID + Status */}
                <div className="flex items-start justify-between mb-3 pb-3 border-b border-slate-100">
                  <div>
                    <p className="text-xs font-medium text-slate-500">Ticket ID</p>
                    <p className="text-sm font-semibold text-blue-600">#{getTicketId(ticket)}</p>
                  </div>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                      STATUS_COLORS[ticket.status] ||
                      "bg-gray-100 text-gray-800 border-gray-300"
                    }`}
                  >
                    {ticket.status || "N/A"}
                  </span>
                </div>

                {/* Title */}
                <div className="mb-3">
                  <p className="text-xs font-medium text-slate-500">Title</p>
                  <p className="text-sm font-semibold text-slate-900 line-clamp-2">
                    {ticket.title || "N/A"}
                  </p>
                </div>

                {/* Customer & Company Grid */}
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <div>
                    <p className="text-xs font-medium text-slate-500">Customer</p>
                    <p className="text-sm text-slate-700 truncate">
                      {getCustomerName(ticket)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Company</p>
                    <p className="text-sm text-slate-700 truncate">
                      {getCompanyName(ticket)}
                    </p>
                  </div>
                </div>

                {/* Assigned To & Priority Grid */}
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <div>
                    <p className="text-xs font-medium text-slate-500">Assigned To</p>
                    <p className="text-sm text-slate-700 truncate">
                      {getAssignedTo(ticket)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Priority</p>
                    <span
                      className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        PRIORITY_COLORS[ticket.priority] ||
                        "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {ticket.priority || "N/A"}
                    </span>
                  </div>
                </div>

                {/* Dates Grid */}
                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100">
                  <div>
                    <p className="text-xs font-medium text-slate-500">Created</p>
                    <p className="text-xs text-slate-600">{formatDate(ticket.created_at)}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Closed</p>
                    <p className="text-xs text-slate-600">
                      {ticket.closed_at ? formatDate(ticket.closed_at) : "-"}
                    </p>
                  </div>
                </div>
              </div>
            ))}

            {/* MOBILE PAGINATION */}
            <div className="flex flex-col gap-4 mt-6 pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <p className="text-xs text-slate-600">
                  {((currentPage - 1) * itemsPerPage) + 1}-{Math.min(currentPage * itemsPerPage, filteredTickets.length)} of {filteredTickets.length}
                </p>
                <select
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="px-2 py-1 border border-gray-300 rounded-md text-xs bg-white"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2">
                  <button
                    onClick={handlePreviousPage}
                    disabled={currentPage === 1}
                    className="inline-flex items-center px-3 py-1.5 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <span className="text-xs text-slate-600 font-medium">
                    {currentPage} / {totalPages}
                  </span>

                  <button
                    onClick={handleNextPage}
                    disabled={currentPage === totalPages}
                    className="inline-flex items-center px-3 py-1.5 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* DESKTOP TABLE VIEW - Only rendered on desktop */}
        {filteredTickets.length > 0 && !isMobile && (
          <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden w-full">
            <div className="w-full overflow-x-auto">
              <table className="w-full border-collapse text-xs sm:text-sm">
                <thead className="bg-gray-50 border-b border-gray-200 sticky top-0 z-10">
                  <tr>
                    <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap bg-gray-50">
                      ID
                    </th>
                    <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider min-w-32 bg-gray-50">
                      Title
                    </th>
                    <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap bg-gray-50">
                      Customer
                    </th>
                    <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap bg-gray-50">
                      Company
                    </th>
                    <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap bg-gray-50">
                      Assigned
                    </th>
                    <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap bg-gray-50">
                      Status
                    </th>
                    <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap bg-gray-50">
                      Priority
                    </th>
                    <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap bg-gray-50">
                      Created
                    </th>
                    <th className="px-2 py-2 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap bg-gray-50">
                      Closed
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {paginatedTickets.map((ticket) => (
                    <tr
                      key={ticket.id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-2 py-2 text-xs sm:text-sm font-medium text-blue-600 whitespace-nowrap">
                        #{getTicketId(ticket)}
                      </td>
                      <td className="px-2 py-2 text-xs sm:text-sm text-gray-900 min-w-32 truncate">
                        {ticket.title || "N/A"}
                      </td>
                      <td className="px-2 py-2 text-xs sm:text-sm text-gray-700 whitespace-nowrap">
                        {getCustomerName(ticket)}
                      </td>
                      <td className="px-2 py-2 text-xs sm:text-sm text-gray-700 whitespace-nowrap">
                        {getCompanyName(ticket)}
                      </td>
                      <td className="px-2 py-2 text-xs sm:text-sm text-gray-700 whitespace-nowrap">
                        {getAssignedTo(ticket)}
                      </td>
                      <td className="px-2 py-2 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium border ${
                            STATUS_COLORS[ticket.status] ||
                            "bg-gray-100 text-gray-800 border-gray-300"
                          }`}
                        >
                          {ticket.status || "N/A"}
                        </span>
                      </td>
                      <td className="px-2 py-2 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium ${
                            PRIORITY_COLORS[ticket.priority] ||
                            "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {ticket.priority || "N/A"}
                        </span>
                      </td>
                      <td className="px-2 py-2 text-xs sm:text-sm text-gray-600 whitespace-nowrap">
                        {formatDate(ticket.created_at)}
                      </td>
                      <td className="px-2 py-2 text-xs sm:text-sm text-gray-600 whitespace-nowrap">
                        {ticket.closed_at ? formatDate(ticket.closed_at) : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* DESKTOP PAGINATION */}
            <div className="flex px-2 sm:px-4 py-3 border-t border-gray-200 flex-col sm:flex-row items-center justify-between gap-3 bg-gray-50 overflow-x-auto">
              <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-xs sm:text-sm">
                <p className="text-gray-600 whitespace-nowrap">
                  Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredTickets.length)} of {filteredTickets.length}
                </p>
                <div className="flex items-center gap-2">
                  <label className="text-gray-600 whitespace-nowrap">Per page:</label>
                  <select
                    value={itemsPerPage}
                    onChange={(e) => {
                      setItemsPerPage(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className="px-2 py-1 border border-gray-300 rounded-md text-xs sm:text-sm bg-white"
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </div>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={handlePreviousPage}
                    disabled={currentPage === 1}
                    className="inline-flex items-center px-3 py-1.5 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Previous
                  </button>

                  <div className="hidden sm:flex items-center gap-1">
                    {renderPageNumbers()}
                  </div>

                  <button
                    onClick={handleNextPage}
                    disabled={currentPage === totalPages}
                    className="inline-flex items-center px-3 py-1.5 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Next
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
