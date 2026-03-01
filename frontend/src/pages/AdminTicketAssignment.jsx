import { useEffect, useState } from "react";
import { getAdminTickets, assignTicket, adminCloseTicket } from "../api/ticket.api";
import { getCustomerSolutionsAdmin } from "../api/solution.api";
import api from "../api/axios";
import { SLABadge } from "../components/SLABadge";
import { Link } from "react-router-dom";
import { useToast } from "../components/toast/usetoast";
import { Calendar, User, MapPin, Phone, Mail, AlertCircle, CheckCircle, Clock, X, Image as ImageIcon } from "lucide-react";
import { SkeletonTicketsPage } from "../components/skeleton/Skeleton";

/* ======================================================
   ADMIN TICKET ASSIGNMENT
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
   SLA HELPER FUNCTIONS
====================================================== */
const calculateSLAHours = (priority) => {
  const slaMap = {
    "Low": 10 * 24,      // 10 days = 240 hours
    "Standard": 5 * 24,  // 5 days = 120 hours
    "Critical": 2 * 24,  // 2 days = 48 hours
  };
  return slaMap[priority] || 240;
};

export default function AdminTicketAssignment() {
  const [tickets, setTickets] = useState([]);
  const [engineers, setEngineers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState("all"); // "all", "7days", "1month", "6months"
  const { showToast } = useToast();

  const loadTickets = async () => {
    try {
      const [ticketsRes, engineersRes] = await Promise.all([
        getAdminTickets(),
        api.get("/admin/support-engineers"),
      ]);
      
      setTickets(Array.isArray(ticketsRes.data) ? ticketsRes.data : []);
      setEngineers(Array.isArray(engineersRes.data) ? engineersRes.data : []);
    } catch (err) {
      console.error("Failed to load admin data", err);
      showToast("Failed to load ticket data", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) {
    return <SkeletonTicketsPage />;
  }

  /* =========================
     DATE FILTER LOGIC
  ========================= */
  const filterTicketsByDate = (ticketsToFilter) => {
    if (dateFilter === "all") return ticketsToFilter;

    const now = new Date();
    let daysAgo = 0;

    switch (dateFilter) {
      case "7days":
        daysAgo = 7;
        break;
      case "1month":
        daysAgo = 30;
        break;
      case "6months":
        daysAgo = 180;
        break;
      default:
        return ticketsToFilter;
    }

    const filterDate = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);

    return ticketsToFilter.filter((ticket) => {
      const ticketDate = new Date(ticket.created_at);
      return ticketDate >= filterDate;
    });
  };

  const filteredTickets = filterTicketsByDate(tickets);
  const openTickets = filteredTickets.filter(t => t.status === "Open");
  const closedTickets = filteredTickets.filter(t => t.status === "Closed");
  const otherTickets = filteredTickets.filter(t => !["Open", "Closed"].includes(t.status));

  return (
    <div className="min-h-screen bg-gray-50 px-3 py-4 sm:px-6 md:px-8 md:py-8">
      <div className="max-w-full mx-auto">
        {/* HEADER */}
        <div className="flex flex-col gap-3 mb-4 sm:mb-6">
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900">Ticket Management</h1>
            <p className="text-xs sm:text-sm text-gray-600 mt-1">Review, assign, and manage support tickets</p>
          </div>
          <Link
            to="/admin/tickets/new"
            className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-semibold transition-all text-xs sm:text-sm w-full sm:w-auto"
          >
            + Create Ticket
          </Link>
        </div>

        {/* DATE FILTERS */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-3 sm:p-4 mb-4 sm:mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Calendar className="h-4 w-4 sm:h-5 sm:w-5 text-gray-600" />
            <h3 className="text-xs sm:text-sm font-semibold text-gray-900">Filter by Date</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setDateFilter("all")}
              className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                dateFilter === "all"
                  ? "bg-blue-600 text-white shadow-md"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              All Tickets
            </button>
            <button
              onClick={() => setDateFilter("7days")}
              className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                dateFilter === "7days"
                  ? "bg-blue-600 text-white shadow-md"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              Past 7 Days
            </button>
            <button
              onClick={() => setDateFilter("1month")}
              className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                dateFilter === "1month"
                  ? "bg-blue-600 text-white shadow-md"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              Past 1 Month
            </button>
            <button
              onClick={() => setDateFilter("6months")}
              className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                dateFilter === "6months"
                  ? "bg-blue-600 text-white shadow-md"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              Past 6 Months
            </button>
          </div>
        </div>

        {filteredTickets.length === 0 && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 sm:p-12 text-center">
            <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 text-sm sm:text-base">No tickets found for the selected date range</p>
          </div>
        )}

        {filteredTickets.length > 0 && (
          <div className="mb-4 text-xs sm:text-sm text-gray-600">
            Showing <span className="font-semibold text-gray-900">{filteredTickets.length}</span> of <span className="font-semibold text-gray-900">{tickets.length}</span> total tickets
          </div>
        )}

        {/* OPEN TICKETS */}
        {openTickets.length > 0 && (
          <div className="mb-4 sm:mb-6">
            <div className="flex items-center gap-2 mb-3">
              <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-yellow-600" />
              <h2 className="text-lg sm:text-xl font-bold text-gray-900">Open Tickets ({openTickets.length})</h2>
            </div>
            <div className="space-y-3">
              {openTickets.map((ticket) => (
                <TicketCard
                  key={ticket.id}
                  ticket={ticket}
                  engineers={engineers}
                  onAssigned={loadTickets}
                />
              ))}
            </div>
          </div>
        )}

        {/* OTHER STATUS TICKETS */}
        {otherTickets.length > 0 && (
          <div className="mb-4 sm:mb-6">
            <div className="flex items-center gap-2 mb-3">
              <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
              <h2 className="text-lg sm:text-xl font-bold text-gray-900">In Progress ({otherTickets.length})</h2>
            </div>
            <div className="space-y-3">
              {otherTickets.map((ticket) => (
                <TicketCard
                  key={ticket.id}
                  ticket={ticket}
                  engineers={engineers}
                  onAssigned={loadTickets}
                />
              ))}
            </div>
          </div>
        )}

        {/* CLOSED TICKETS */}
        {closedTickets.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5 text-green-600" />
              <h2 className="text-lg sm:text-xl font-bold text-gray-900">Closed Tickets ({closedTickets.length})</h2>
            </div>
            <div className="space-y-3">
              {closedTickets.map((ticket) => (
                <TicketCard
                  key={ticket.id}
                  ticket={ticket}
                  engineers={engineers}
                  onAssigned={loadTickets}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ======================================================
   TICKET CARD
====================================================== */

function TicketCard({ ticket, engineers, onAssigned }) {
  const [solutions, setSolutions] = useState([]);
  const [customerSolutionId, setCustomerSolutionId] = useState("");
  const [selectedSolution, setSelectedSolution] = useState(null);
  const [engineerId, setEngineerId] = useState("");

  const [priority, setPriority] = useState("Standard");
  const [supportMode, setSupportMode] = useState("Remote");
  const [serviceType, setServiceType] = useState("");

  const [assigning, setAssigning] = useState(false);
  const [loadingSolutions, setLoadingSolutions] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [adminComment, setAdminComment] = useState("");
  const [isClosing, setIsClosing] = useState(false);
  const { showToast } = useToast();

  /* =========================
     LOAD CUSTOMER SOLUTIONS (PO)
  ========================= */
  useEffect(() => {
    if (ticket.status !== "Open" || !ticket.customer_id) return;

    setLoadingSolutions(true);
    setSolutions([]);
    setCustomerSolutionId("");
    setSelectedSolution(null);
    setServiceType("");
      
    getCustomerSolutionsAdmin(ticket.customer_id)
      .then((res) => {
        const data = res.data;
        console.log(data);
        
        setSolutions(Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : []);
      })
      .catch(() => setSolutions([]))
      .finally(() => setLoadingSolutions(false));
    
  }, [ticket.status, ticket.customer_id]);

  /* =========================
     HANDLE PO SELECTION
  ========================= */
  const handleSolutionChange = (csId) => {
    setCustomerSolutionId(csId);
    
    // Find the selected solution
    const selected = solutions.find(s => s.id === csId);
    setSelectedSolution(selected);
    
    // Auto-select service type based on contract type
    if (selected) {
      setServiceType(selected.contract_type || "Service");
    }
  };

  /* =========================
     ASSIGN TICKET
  ========================= */
  const assign = async () => {
    if (!customerSolutionId || !engineerId) {
      showToast("Please select PO and Engineer", "error");
      return;
    }

    setAssigning(true);
    try {
      await assignTicket(ticket.id, {
        customer_solution_id: customerSolutionId,
        engineer_id: engineerId,
        priority,
        support_mode: supportMode,
        service_call_type: serviceType,
      });

      showToast("Ticket assigned successfully", "success");
      onAssigned();
    } catch (err) {
      showToast(err.response?.data?.error || "Assignment failed", "error");
    } finally {
      setAssigning(false);
    }
  };

  /* =========================
     HANDLE ADMIN CLOSE TICKET
  ========================= */
  const handleAdminCloseTicket = async () => {
    if (!adminComment.trim()) {
      showToast("Please enter a comment before closing the ticket", "error");
      return;
    }

    setIsClosing(true);
    try {
      await adminCloseTicket(ticket.id, adminComment);
      showToast("Ticket closed successfully", "success");
      setShowCloseModal(false);
      setAdminComment("");
      onAssigned(); // Refresh the ticket list
    } catch (err) {
      showToast(err.response?.data?.error || "Failed to close ticket", "error");
    } finally {
      setIsClosing(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "—";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const isClosed = ticket.status === "Closed";

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden">
      {/* TICKET HEADER */}
      <div className="bg-slate-50 px-3 sm:px-4 py-3 border-b border-slate-200">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm sm:text-base font-bold text-blue-600">#{ticket.id?.slice(0, 8)}</h3>
            <span className={`px-2 py-1 rounded-full text-xs font-semibold border ${STATUS_COLORS[ticket.status] || "bg-gray-100 text-gray-800"}`}>
              {ticket.status}
            </span>
            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${PRIORITY_COLORS[ticket.priority] || "bg-gray-100 text-gray-800"}`}>
              {ticket.priority || "Standard"}
            </span>
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-gray-900 mb-0.5">{ticket.title}</h2>
            <p className="text-xs sm:text-sm text-gray-600 line-clamp-2">{ticket.description}</p>
          </div>
          {/* SLA Duration Display */}
          {ticket.priority && (
            <div className="pt-1 flex items-center gap-2">
              {(() => {
                const slaHours = calculateSLAHours(ticket.priority);
                const slaDays = slaHours / 24;
                return (
                  <span className="text-xs font-semibold text-green-600 bg-green-50 px-2.5 py-1 rounded">
                    SLA: {slaDays} days
                  </span>
                );
              })()}
            </div>
          )}
          <Link
            to={`/admin/tickets/${ticket.id}`}
            className="inline-flex items-center gap-1 bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded-full text-xs font-semibold transition-colors w-fit mt-1"
          >
            View Details →
          </Link>
        </div>
      </div>

      {/* TICKET DETAILS */}
      <div className="px-3 sm:px-4 py-3 border-b border-slate-200 bg-white">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
          {/* Customer Info */}
          <div className="bg-slate-50 rounded-lg p-2 sm:p-3">
            <p className="text-xs text-gray-600 font-semibold mb-1 flex items-center gap-1">
              <User className="h-3 w-3 sm:h-4 sm:w-4" /> Customer
            </p>
            <p className="text-xs sm:text-sm font-semibold text-gray-900">{ticket.customer?.name || "N/A"}</p>
            {ticket.customer?.email && (
              <p className="text-xs text-gray-600 flex items-center gap-1 mt-1 truncate">
                <Mail className="h-3 w-3 shrink-0" /> {ticket.customer.email}
              </p>
            )}
            {ticket.customer?.phone && (
              <p className="text-xs text-gray-600 flex items-center gap-1 truncate">
                <Phone className="h-3 w-3 shrink-0" /> {ticket.customer.phone}
              </p>
            )}
          </div>

          {/* Company */}
          <div className="bg-slate-50 rounded-lg p-2 sm:p-3">
            <p className="text-xs text-gray-600 font-semibold mb-1 flex items-center gap-1">
              <MapPin className="h-3 w-3 sm:h-4 sm:w-4" /> Company
            </p>
            <p className="text-xs sm:text-sm font-semibold text-gray-900 truncate">{ticket.customer?.company?.name || "N/A"}</p>
          </div>

          {/* Created Date */}
          <div className="bg-slate-50 rounded-lg p-2 sm:p-3">
            <p className="text-xs text-gray-600 font-semibold mb-1 flex items-center gap-1">
              <Calendar className="h-3 w-3 sm:h-4 sm:w-4" /> Created
            </p>
            <p className="text-xs sm:text-sm font-semibold text-gray-900">{formatDate(ticket.created_at)}</p>
          </div>

          {/* Assigned Engineer */}
          <div className="bg-slate-50 rounded-lg p-2 sm:p-3">
            <p className="text-xs text-gray-600 font-semibold mb-1 flex items-center gap-1">
              <User className="h-3 w-3 sm:h-4 sm:w-4" /> Assigned To
            </p>
            <p className="text-xs sm:text-sm font-semibold text-gray-900">
              {ticket.support_engineer?.user?.name || "Unassigned"}
            </p>
          </div>
        </div>
      </div>

      {/* CLOSED TICKET - SHOW PROOF IMAGES */}
      {isClosed && ticket.attachments && ticket.attachments.length > 0 && (
        <div className="px-3 sm:px-4 py-3 border-b border-slate-200 bg-blue-50">
          <div className="flex items-center gap-2 mb-3">
            <ImageIcon className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
            <h4 className="font-semibold text-xs sm:text-sm text-gray-900">Proof of Completion ({ticket.attachments.length})</h4>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {ticket.attachments.map((attachment, idx) => (
              <div
                key={idx}
                className="bg-white rounded-lg border-2 border-blue-200 overflow-hidden cursor-pointer hover:border-blue-400 transition-colors"
                onClick={() => setSelectedImage(attachment)}
              >
                <img
                  src={attachment.url || attachment.file_url}
                  alt={`Proof ${idx + 1}`}
                  className="w-full h-24 sm:h-32 object-cover"
                />
                <p className="text-xs text-gray-600 p-1 sm:p-2 text-center truncate">
                  {attachment.file_name || `Proof ${idx + 1}`}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ASSIGNMENT FORM (Only for Open Tickets) */}
      {ticket.status === "Open" && (
        <div className="px-3 sm:px-4 py-4 bg-slate-50">
          <h4 className="font-semibold text-sm sm:text-base text-gray-900 mb-3">Assign Ticket</h4>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
            {/* LEFT COLUMN */}
            <div className="space-y-3">
              {/* Customer PO */}
              <div>
                <label className="text-xs font-semibold text-gray-700 mb-1 block">Customer PO *</label>
                <select
                  value={customerSolutionId}
                  onChange={(e) => handleSolutionChange(e.target.value)}
                  className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100"
                  disabled={loadingSolutions}
                >
                  <option value="">
                    {loadingSolutions ? "Loading POs..." : "Select PO"}
                  </option>
                  {solutions.map((cs) => (
                    <option key={cs.id} value={cs.id}>
                      PO: {cs.po_number} | {cs.title} | {cs.contract_type}
                    </option>
                  ))}
                </select>

                {/* Selected Solution Details */}
                {selectedSolution && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-2 space-y-2">
                    {/* PO Number */}
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-gray-600">PO Number:</span>
                      <span className="text-xs font-bold text-blue-700">{selectedSolution.po_number}</span>
                    </div>

                    {/* Solution Title */}
                    <div className="border-t border-blue-100 pt-2">
                      <span className="text-xs font-semibold text-gray-600 block mb-1">Solution:</span>
                      {
                      console.log(selectedSolution)
                      
                      }
                      <div className="font-semibold text-gray-900">{selectedSolution.solution.title}</div>
                    </div>

                    {/* PO Description */}
                    {selectedSolution.description && (
                      <div className="border-t border-blue-100 pt-2">
                        <span className="text-xs font-semibold text-gray-600 block mb-1">Description:</span>
                        <p className="text-xs text-gray-700 bg-white rounded px-2 py-1 border border-blue-100">
                          {selectedSolution.description}
                        </p>
                      </div>
                    )}

                    {/* Contract Dates */}
                    <div className="border-t border-blue-100 pt-2">
                      <span className="text-xs font-semibold text-gray-600 block mb-1">Contract Details:</span>
                      <div className="grid grid-cols-2 gap-2 text-gray-700 text-xs">
                        {selectedSolution.contract_type === "AMC" ? (
                          <>
                            <div>
                              <span className="text-gray-600 text-xs">AMC Start:</span>
                              <p className="font-medium">{formatDate(selectedSolution.amc_start_date)}</p>
                            </div>
                            <div>
                              <span className="text-gray-600 text-xs">AMC End:</span>
                              <p className="font-medium">{formatDate(selectedSolution.amc_end_date)}</p>
                            </div>
                          </>
                        ) : selectedSolution.contract_type === "Warranty" ? (
                          <>
                            <div>
                              <span className="text-gray-600 text-xs">Warranty Start:</span>
                              <p className="font-medium">{formatDate(selectedSolution.warranty_start_date)}</p>
                            </div>
                            <div>
                              <span className="text-gray-600 text-xs">Warranty End:</span>
                              <p className="font-medium">{formatDate(selectedSolution.warranty_end_date)}</p>
                            </div>
                          </>
                        ) : (
                          <div>
                            <span className="text-gray-600 text-xs">Chargeable Type:</span>
                            <p className="font-medium">{selectedSolution.chargeable_type || "—"}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Service Type */}
              <div>
                <label className="text-xs font-semibold text-gray-700 mb-1 block">Service Type</label>
                <div className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg p-2 bg-gray-100 text-gray-700">
                  {serviceType || "Select PO first"}
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN */}
            <div className="space-y-3">
              {/* Priority */}
              <div>
                <label className="text-xs font-semibold text-gray-700 mb-1 block">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="Low">Low</option>
                  <option value="Standard">Standard</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>

              {/* Support Mode */}
              <div>
                <label className="text-xs font-semibold text-gray-700 mb-1 block">Support Mode</label>
                <select
                  value={supportMode}
                  onChange={(e) => setSupportMode(e.target.value)}
                  className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="Remote">Remote</option>
                  <option value="On-site">On-site</option>
                  <option value="Phone">Phone</option>
                </select>
              </div>

              {/* Engineer */}
              <div>
                <label className="text-xs font-semibold text-gray-700 mb-1 block">Support Engineer *</label>
                <select
                  value={engineerId}
                  onChange={(e) => setEngineerId(e.target.value)}
                  className="w-full text-xs sm:text-sm border border-slate-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select engineer</option>
                  {engineers.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.user?.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* SUBMIT BUTTON */}
          <button
            onClick={assign}
            disabled={assigning || !customerSolutionId || !engineerId}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 sm:py-3 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm"
          >
            {assigning ? (
              <>
                <div className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Assigning...
              </>
            ) : (
              "Confirm Assignment"
            )}
          </button>
        </div>
      )}

      {/* IMAGE MODAL */}
      {selectedImage && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-3">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-auto">
            <div className="flex justify-between items-center p-3 sm:p-4 border-b border-slate-200 sticky top-0 bg-white">
              <h3 className="font-semibold text-sm sm:text-base text-gray-900">Proof Image</h3>
              <button
                onClick={() => setSelectedImage(null)}
                className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="h-5 w-5 sm:h-6 sm:w-6 text-gray-600" />
              </button>
            </div>
            <div className="p-3 sm:p-4">
              <img
                src={selectedImage.url || selectedImage.file_url}
                alt="Proof"
                className="w-full max-h-96 object-contain"
              />
            </div>
            <div className="p-3 sm:p-4 border-t border-slate-200 bg-gray-50">
              <p className="text-xs sm:text-sm text-gray-600">
                <strong>File:</strong> {selectedImage.file_name || "Unknown"}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
