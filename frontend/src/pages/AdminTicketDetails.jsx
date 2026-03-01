import { useEffect, useState } from "react";
import { useNavigate, Link, useParams } from "react-router-dom";
import { getAdminTickets, adminCloseTicket } from "../api/ticket.api";
import { getCustomerSolutionsAdmin } from "../api/solution.api";
import api from "../api/axios";
import { useToast } from "../components/toast/usetoast";
import {
  Calendar,
  User,
  MapPin,
  Phone,
  Mail,
  AlertCircle,
  CheckCircle,
  Clock,
  X,
  Image as ImageIcon,
  ChevronLeft,
  Download,
  ExternalLink,
  FileText,
  XCircle,
} from "lucide-react";

/* ======================================================
   SKELETON LOADER
====================================================== */
function AdminTicketDetailsSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Back button skeleton */}
        <div className="h-10 w-36 bg-slate-200 rounded-lg animate-pulse mb-6" />
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Ticket header card */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="space-y-2 flex-1">
                  <div className="h-7 w-3/4 bg-slate-200 rounded animate-pulse" />
                  <div className="h-5 w-48 bg-slate-200 rounded animate-pulse" />
                </div>
                <div className="h-8 w-24 bg-slate-200 rounded-full animate-pulse" />
              </div>
              <div className="space-y-3 mt-6">
                <div className="h-4 w-full bg-slate-200 rounded animate-pulse" />
                <div className="h-4 w-full bg-slate-200 rounded animate-pulse" />
                <div className="h-4 w-2/3 bg-slate-200 rounded animate-pulse" />
              </div>
            </div>
            
            {/* Details grid card */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <div className="h-6 w-32 bg-slate-200 rounded animate-pulse mb-4" />
              <div className="grid grid-cols-2 gap-4">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="h-10 w-10 bg-slate-200 rounded-lg animate-pulse" />
                    <div className="space-y-1 flex-1">
                      <div className="h-3 w-16 bg-slate-200 rounded animate-pulse" />
                      <div className="h-4 w-24 bg-slate-200 rounded animate-pulse" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          
          {/* Sidebar */}
          <div className="space-y-6">
            {/* Actions card */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <div className="h-6 w-24 bg-slate-200 rounded animate-pulse mb-4" />
              <div className="space-y-3">
                <div className="h-10 w-full bg-slate-200 rounded-lg animate-pulse" />
                <div className="h-10 w-full bg-slate-200 rounded-lg animate-pulse" />
              </div>
            </div>
            
            {/* Customer info card */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
              <div className="h-6 w-32 bg-slate-200 rounded animate-pulse mb-4" />
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="h-5 w-5 bg-slate-200 rounded animate-pulse" />
                    <div className="h-4 w-32 bg-slate-200 rounded animate-pulse" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ======================================================
   ADMIN TICKET DETAILS PAGE
====================================================== */

const STATUS_COLORS = {
  Open: "bg-yellow-100 text-yellow-800 border-yellow-300",
  Assigned: "bg-blue-100 text-blue-800 border-blue-300",
  InProgress: "bg-purple-100 text-purple-800 border-purple-300",
  Closed: "bg-green-100 text-green-800 border-green-300",
  Escalated: "bg-red-100 text-red-800 border-red-300",
};

const PRIORITY_COLORS = {
  Low: "bg-slate-100 text-slate-800 border-slate-300",
  Standard: "bg-blue-100 text-blue-800 border-blue-300",
  Critical: "bg-red-100 text-red-800 border-red-300",
};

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

export default function AdminTicketDetails() {
  const navigate = useNavigate();
  const { id: ticketId } = useParams();
  const { showToast } = useToast();
  const [allTickets, setAllTickets] = useState([]);
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(null);
  const [engineers, setEngineers] = useState([]);
  const [solutions, setSolutions] = useState([]);
  const [selectedSolution, setSelectedSolution] = useState(null);
  const [loadingSolutions, setLoadingSolutions] = useState(false);
  const [assignmentForm, setAssignmentForm] = useState({
    customerSolutionId: "",
    engineerId: "",
    priority: "Standard",
    supportMode: "Email",
    serviceType: "Service",
  });
  const [assigning, setAssigning] = useState(false);
  const [isReassigning, setIsReassigning] = useState(false);
  const [reassignForm, setReassignForm] = useState({
    engineerId: "",
  });
  const [isCloseDialogOpen, setIsCloseDialogOpen] = useState(false);
  const [closeComment, setCloseComment] = useState("");
  const [isClosing, setIsClosing] = useState(false);

  // Load ALL tickets and engineers
  useEffect(() => {
    const load = async () => {
      try {
        const [ticketsRes, engineersRes] = await Promise.all([
          getAdminTickets(),
          api.get("/admin/support-engineers"),
        ]);

        const tickets = Array.isArray(ticketsRes.data) ? ticketsRes.data : [];
        console.log("Loaded tickets:", tickets.length);
        console.log(tickets);
        
        setAllTickets(tickets);
        
        // Find ticket by ID from URL, or use first ticket as fallback
        if (ticketId) {
          const foundTicket = tickets.find(t => t.id === ticketId);
          if (foundTicket) {
            setTicket(foundTicket);
          } else {
            showToast("Ticket not found", "error");
            if (tickets.length > 0) {
              setTicket(tickets[0]); // Fallback to first ticket
            }
          }
        } else {
          // No ID in URL, use first ticket
          if (tickets.length > 0) {
            setTicket(tickets[0]);
          } else {
            showToast("No tickets found", "error");
          }
        }

        setEngineers(Array.isArray(engineersRes.data) ? engineersRes.data : []);
      } catch (err) {
        console.error("Failed to load ticket", err);
        showToast("Failed to load ticket details", "error");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [showToast, ticketId]);

  // Load solutions when customer is available
  useEffect(() => {
    if (ticket?.customer_id && ticket?.status === "Open") {
      setLoadingSolutions(true);
      getCustomerSolutionsAdmin(ticket.customer_id)
        .then((res) => setSolutions(res.data || []))
        .catch(() => setSolutions([]))
        .finally(() => setLoadingSolutions(false));
    }
  }, [ticket?.customer_id, ticket?.status]);

  // Debug: Log attachments structure
  useEffect(() => {
    if (ticket?.attachments && ticket.attachments.length > 0) {
      console.log("=== DEBUG: Ticket Attachments ===");
      console.log("Total attachments:", ticket.attachments.length);
      console.log("Full attachments array:", ticket.attachments);
      console.log("First attachment object:", ticket.attachments[0]);
      console.log("Available fields in first attachment:", Object.keys(ticket.attachments[0]));
    }
  }, [ticket?.id, ticket?.attachments]);

  // Debug: Log closure proof image
  useEffect(() => {
    if (ticket?.closure_proof_image) {
      console.log("🔍 DEBUG: Closure Proof Image URL:", ticket.closure_proof_image);
      console.log("🔍 DEBUG: Full ticket object:", ticket);
    } else {
      console.log("⚠️ WARNING: closure_proof_image is NULL or empty");
    }
  }, [ticket]);

  const formatDate = (dateString) => {
    if (!dateString) return "—";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const handleAssign = async () => {
    if (!assignmentForm.customerSolutionId || !assignmentForm.engineerId) {
      showToast("Please select PO and Engineer", "error");
      return;
    }

    setAssigning(true);
    try {
      await api.post(`/admin/tickets/${ticket.id}/assign`, {
        customer_solution_id: assignmentForm.customerSolutionId,
        engineer_id: assignmentForm.engineerId,
        priority: assignmentForm.priority,
        support_mode: assignmentForm.supportMode,
        service_call_type: assignmentForm.serviceType,
      });

      showToast("Ticket assigned successfully", "success");
      // Reload ticket
      const res = await getAdminTickets();
      const updated = res.data.find((t) => t.id === ticket.id);
      if (updated) setTicket(updated);
    } catch (err) {
      showToast(err.response?.data?.error || "Assignment failed", "error");
    } finally {
      setAssigning(false);
    }
  };

  /* =========================
     HANDLE REASSIGN
  ========================= */
  const handleReassign = async () => {
    if (!reassignForm.engineerId) {
      showToast("Please select an engineer", "error");
      return;
    }

    // Don't allow reassigning to the same engineer
    if (reassignForm.engineerId === ticket.assigned_engineer_id) {
      showToast("Please select a different engineer", "warning");
      return;
    }

    setAssigning(true);
    try {
      await api.post(`/admin/tickets/${ticket.id}/reassign`, {
        engineer_id: reassignForm.engineerId,
      });

      showToast("Ticket reassigned successfully", "success");
      setIsReassigning(false);
      setReassignForm({ engineerId: "" });
      
      // Reload ticket
      const res = await getAdminTickets();
      const updated = res.data.find((t) => t.id === ticket.id);
      if (updated) setTicket(updated);
    } catch (err) {
      showToast(err.response?.data?.error || "Reassignment failed", "error");
    } finally {
      setAssigning(false);
    }
  };

  /* =========================
     HANDLE CLOSE TICKET
  ========================= */
  const handleCloseTicket = async () => {
    if (!closeComment.trim()) {
      showToast("Please enter a comment", "error");
      return;
    }

    setIsClosing(true);
    try {
      await adminCloseTicket(ticket.id, closeComment);

      showToast("Ticket closed successfully", "success");
      setIsCloseDialogOpen(false);
      setCloseComment("");
      
      // Reload ticket
      const res = await getAdminTickets();
      const updated = res.data.find((t) => t.id === ticket.id);
      if (updated) setTicket(updated);
    } catch (err) {
      showToast(err.response?.data?.error || "Failed to close ticket", "error");
    } finally {
      setIsClosing(false);
    }
  };

  if (loading) {
    return <AdminTicketDetailsSkeleton />;
  }

  if (!ticket) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-gray-600 text-lg">Ticket not found</p>
          <button
            onClick={() => navigate("/admin/tickets")}
            className="mt-4 inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg"
          >
            <ChevronLeft className="h-4 w-4" /> Back to Tickets
          </button>
        </div>
      </div>
    );
  }

  const hasProofs = ticket.attachments && ticket.attachments.length > 0;
  const isImageFile = (filename) => {
    const ext = filename?.toLowerCase().split(".").pop();
    return ["jpg", "jpeg", "png", "gif", "webp"].includes(ext);
  };

  const imageAttachments = (ticket.attachments || []).filter((a) =>
    isImageFile(a.file_name)
  );
  const otherAttachments = (ticket.attachments || []).filter(
    (a) => !isImageFile(a.file_name)
  );

  // Prepare closure proof image for display
  const closureProofImage = ticket.closure_proof_image ? {
    file_url: ticket.closure_proof_image,
    file_name: "Closure Proof Image",
    url: ticket.closure_proof_image,
  } : null;

  // Combine closure proof image with other image attachments
  const allProofImages = closureProofImage 
    ? [closureProofImage, ...imageAttachments] 
    : imageAttachments;

  return (
    <div className="min-h-screen bg-gray-50 px-3 sm:px-4 md:px-6 lg:px-8 py-4 sm:py-6 pb-32 sm:pb-24 lg:pb-8">
      <div className="max-w-6xl mx-auto">
        {/* MOBILE HEADER - OPTIMIZED FOR SMALL SCREENS */}
        <div className="mb-4 sm:mb-6">
          <button
            onClick={() => navigate("/admin/tickets")}
            className="inline-flex items-center justify-center gap-2 bg-white hover:bg-gray-100 text-gray-700 px-3 sm:px-4 py-2 rounded-lg font-semibold transition-all border border-gray-300 text-sm sm:text-base"
          >
            <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" /> Back
          </button>
        </div>

        {/* TICKET SELECTOR - FULL WIDTH ON MOBILE */}
        <div className="mb-4 sm:mb-6">
          <select
            value={ticket?.id || ""}
            onChange={(e) => {
              const selectedTicket = allTickets.find(t => t.id === e.target.value);
              if (selectedTicket) {
                setTicket(selectedTicket);
                setAssignmentForm({
                  customerSolutionId: "",
                  engineerId: "",
                  priority: "Standard",
                  supportMode: "Email",
                  serviceType: "Service",
                });
              }
            }}
            className="w-full px-3 sm:px-4 py-2 sm:py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-sm sm:text-base"
          >
            <option value="">Select a ticket...</option>
            {allTickets.map((t) => (
              <option key={t.id} value={t.id}>
                #{t.id?.slice(0, 8)} - {t.title} ({t.status})
              </option>
            ))}
          </select>
        </div>

        {/* TICKET TITLE - RESPONSIVE TEXT */}
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 overflow-wrap-break-word">
            Ticket #{ticket.id?.slice(0, 8)}
          </h1>
          <p className="text-sm sm:text-base text-gray-600 mt-1 sm:mt-2 overflow-wrap-break-word">{ticket.title}</p>
        </div>

        {/* MAIN CONTENT GRID - RESPONSIVE LAYOUT */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* LEFT COLUMN - TICKET INFO */}
          <div className="lg:col-span-2 space-y-4 sm:space-y-6">
            {/* TICKET HEADER CARD */}
            <div className="bg-white rounded-lg sm:rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-linear-to-r from-blue-600 to-blue-700 px-4 sm:px-6 py-4 sm:py-6">
                <h2 className="text-lg sm:text-2xl font-bold text-white mb-1 sm:mb-2 overflow-wrap-break-word">
                  {ticket.title}
                </h2>
                <p className="text-blue-100 text-sm sm:text-base line-clamp-3 sm:line-clamp-none">{ticket.description}</p>
              </div>

              {/* STATUS & PRIORITY - RESPONSIVE FLEX */}
              <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-200 flex flex-wrap gap-2 sm:gap-3">
                <span
                  className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-semibold border whitespace-nowrap ${STATUS_COLORS[ticket.status] || "bg-gray-100"}`}
                >
                  {ticket.status}
                </span>
                <span
                  className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-semibold border whitespace-nowrap ${PRIORITY_COLORS[ticket.priority] || "bg-gray-100"}`}
                >
                  {ticket.priority || "Standard"}
                </span>
                {ticket.priority && (
                  <span className="text-xs sm:text-sm font-semibold text-green-600 bg-green-50 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full whitespace-nowrap border border-green-300">
                    SLA: {calculateSLAHours(ticket.priority) / 24} days
                  </span>
                )}
              </div>

              {/* DETAILS GRID - STACKED ON MOBILE */}
              <div className="px-4 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-0 sm:grid sm:grid-cols-2 sm:gap-6">
                {/* Customer Info */}
                <div className="min-w-0">
                  <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-2 flex items-center gap-2">
                    <User className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" /> Customer
                  </p>
                  <p className="text-base sm:text-lg font-bold text-gray-900 overflow-wrap-break-word">
                    {ticket.customer?.name || "N/A"}
                  </p>
                  {ticket.customer?.email && (
                    <p className="text-xs sm:text-sm text-gray-600 flex items-start gap-2 mt-1 break-all">
                      <Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 mt-0.5" /> 
                      <span>{ticket.customer.email}</span>
                    </p>
                  )}
                  {ticket.customer?.phone && (
                    <p className="text-xs sm:text-sm text-gray-600 flex items-center gap-2 mt-1">
                      <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" /> {ticket.customer.phone}
                    </p>
                  )}
                </div>

                {/* Company */}
                <div className="min-w-0">
                  <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-2 flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" /> Company
                  </p>
                  <p className="text-base sm:text-lg font-bold text-blue-600 overflow-wrap-break-word">
                    {ticket.customer?.company?.name || "N/A"}
                  </p>
                </div>

                {/* Created Date */}
                <div className="min-w-0">
                  <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-2 flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" /> Created
                  </p>
                  <p className="text-base sm:text-lg font-bold text-gray-900 overflow-wrap-break-word">
                    {formatDate(ticket.created_at)}
                  </p>
                </div>

                {/* Assigned Engineer */}
                <div className="min-w-0">
                  <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-2 flex items-center gap-2">
                    <CheckCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" /> Assigned To
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-base sm:text-lg font-bold text-gray-900 overflow-wrap-break-word flex-1">
                      {ticket.support_engineer?.user?.name || "Unassigned"}
                    </p>
                    {ticket.status !== "Closed" && ticket.support_engineer && (
                      <button
                        onClick={() => setIsReassigning(!isReassigning)}
                        className="text-xs px-2 sm:px-3 py-1 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors font-semibold whitespace-nowrap shrink-0"
                      >
                        {isReassigning ? "Cancel" : "Reassign"}
                      </button>
                    )}
                  </div>

                  {/* Reassign Form */}
                  {isReassigning && ticket.status !== "Closed" && (
                    <div className="mt-3 sm:mt-4 p-3 sm:p-4 bg-blue-50 rounded-lg border border-blue-200 space-y-3">
                      <div>
                        <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">
                          Assign To Different Engineer
                        </label>
                        <select
                          value={reassignForm.engineerId}
                          onChange={(e) =>
                            setReassignForm({
                              ...reassignForm,
                              engineerId: e.target.value,
                            })
                          }
                          className="w-full px-3 sm:px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm sm:text-base"
                        >
                          <option value="">Select Engineer</option>
                          {engineers.map((eng) => (
                            <option key={eng.id} value={eng.id}>
                              {eng.user?.name || eng.name}
                              {eng.id === ticket.assigned_engineer_id && " (Current)"}
                            </option>
                          ))}
                        </select>
                      </div>
                      <button
                        onClick={handleReassign}
                        disabled={assigning || !reassignForm.engineerId}
                        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold py-2 rounded-lg transition-all flex items-center justify-center gap-2 text-sm sm:text-base"
                      >
                        {assigning ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                            Reassigning...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="h-4 w-4" /> Confirm
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* PROOF IMAGES SECTION */}
            {ticket.status === "Closed" && (
              <div className="bg-white rounded-lg sm:rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-4 sm:px-6 py-3 sm:py-4 bg-linear-to-r from-green-50 to-emerald-50 border-b border-slate-200">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="flex items-center justify-center h-8 sm:h-10 w-8 sm:w-10 rounded-full bg-green-600 shrink-0">
                      <ImageIcon className="h-5 sm:h-6 w-5 sm:w-6 text-white" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-lg sm:text-xl font-bold text-gray-900">
                        Proof of Completion
                      </h3>
                      <p className="text-xs sm:text-sm text-gray-600">
                        {allProofImages.length} image
                        {allProofImages.length !== 1 ? "s" : ""} found
                      </p>
                    </div>
                  </div>
                </div>

                {allProofImages.length > 0 ? (
                  <div className="p-4 sm:p-6">
                    {/* IMAGE GRID - RESPONSIVE */}
                    <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 mb-6">
                      {allProofImages.map((image, idx) => (
                        <div
                          key={idx}
                          className="group relative rounded-lg overflow-hidden border-2 border-gray-200 hover:border-blue-500 transition-all cursor-pointer bg-gray-100"
                          onClick={() => setSelectedImage(image)}
                        >
                          <img
                            src={image.file_url}
                            alt={image.file_name || "Proof image"}
                            className="w-full h-32 sm:h-40 lg:h-48 object-cover group-hover:opacity-75 transition-opacity"
                            onError={(e) => {
                              e.target.src =
                                "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Crect fill='%23f3f4f6' width='400' height='400'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%239ca3af' font-family='system-ui' font-size='16'%3EImage not available%3C/text%3E%3C/svg%3E";
                            }}
                          />
                          {/* HOVER OVERLAY */}
                          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all flex items-center justify-center">
                            <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                              <div className="bg-white rounded-full p-2 sm:p-3">
                                <ImageIcon className="h-4 sm:h-6 w-4 sm:w-6 text-blue-600" />
                              </div>
                            </div>
                          </div>
                          {/* FILENAME */}
                          <div className="absolute bottom-0 left-0 right-0 bg-linear-to-t from-black to-transparent p-2 sm:p-3">
                            <p className="text-white text-xs sm:text-sm font-semibold truncate">
                              {image.file_name}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* OTHER ATTACHMENTS */}
                    {otherAttachments.length > 0 && (
                      <div className="mt-4 sm:mt-6 pt-4 sm:pt-6 border-t border-slate-200">
                        <p className="text-xs sm:text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                          <FileText className="h-3.5 sm:h-4 w-3.5 sm:w-4 shrink-0" /> Other Attachments (
                          {otherAttachments.length})
                        </p>
                        <div className="space-y-2">
                          {otherAttachments.map((file, idx) => (
                            <a
                              key={idx}
                              href={file.url || file.file_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-between p-2 sm:p-3 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 transition-colors"
                            >
                              <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                                <FileText className="h-4 sm:h-5 w-4 sm:w-5 text-gray-600 shrink-0" />
                                <p className="text-xs sm:text-sm font-semibold text-gray-900 truncate">
                                  {file.file_name}
                                </p>
                              </div>
                              <ExternalLink className="h-3.5 sm:h-4 w-3.5 sm:w-4 text-gray-400 ml-2 shrink-0" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-6 sm:p-8 text-center">
                    <ImageIcon className="h-12 sm:h-16 w-12 sm:w-16 text-gray-300 mx-auto mb-3" />
                    <p className="text-sm sm:text-base text-gray-600">
                      No proof images uploaded for this ticket
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* ASSIGNMENT FORM - FOR OPEN TICKETS */}
            {ticket.status === "Open" && (
              <div className="bg-white rounded-lg sm:rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-4 sm:px-6 py-3 sm:py-4 bg-linear-to-r from-blue-50 to-indigo-50 border-b border-slate-200">
                  <h3 className="text-lg sm:text-xl font-bold text-gray-900">
                    Assign Ticket
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-600 mt-1">
                    Assign this ticket to an engineer
                  </p>
                </div>

                <div className="p-4 sm:p-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                    {/* CUSTOMER PO */}
                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">
                        Customer PO <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={assignmentForm.customerSolutionId}
                        onChange={(e) => {
                          setAssignmentForm({
                            ...assignmentForm,
                            customerSolutionId: e.target.value,
                          });
                          const selected = solutions.find(s => s.id === e.target.value);
                          setSelectedSolution(selected || null);
                        }}
                        disabled={loadingSolutions}
                        className="w-full px-3 sm:px-4 py-2 sm:py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100 text-sm sm:text-base"
                      >
                        <option value="">
                          {loadingSolutions
                            ? "Loading..."
                            : "Select a PO"}
                        </option>
                        {solutions.map((sol) => (
                          <option key={sol.id} value={sol.id}>
                            {sol.po_number} -{" "}
                            {sol.service_type}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* ENGINEER */}
                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">
                        Assign To <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={assignmentForm.engineerId}
                        onChange={(e) =>
                          setAssignmentForm({
                            ...assignmentForm,
                            engineerId: e.target.value,
                          })
                        }
                        className="w-full px-3 sm:px-4 py-2 sm:py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm sm:text-base"
                      >
                        <option value="">Select Engineer</option>
                        {engineers.map((eng) => (
                          <option key={eng.id} value={eng.id}>
                            {eng.user?.name || eng.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* SELECTED SOLUTION DETAILS */}
                  {selectedSolution && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 sm:p-4 mt-4 sm:mt-6 space-y-3 text-sm">
                      {/* PO Number */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-semibold text-gray-600">PO Number:</span>
                        <span className="text-xs sm:text-sm font-bold text-blue-700 text-right">{selectedSolution.po_number}</span>
                      </div>

                      {/* Solution Title */}
                      <div className="border-t border-blue-100 pt-3">
                        <span className="text-xs sm:text-sm font-semibold text-gray-600 block mb-1">Solution:</span>
                        <div className="font-semibold text-gray-900 text-sm overflow-wrap-break-word">{selectedSolution.solution?.title || selectedSolution.title}</div>
                      </div>

                      {/* PO Description */}
                      {selectedSolution.description && (
                        <div className="border-t border-blue-100 pt-3">
                          <span className="text-xs sm:text-sm font-semibold text-gray-600 block mb-1">Description:</span>
                          <p className="text-xs sm:text-sm text-gray-700 bg-white rounded px-3 py-2 border border-blue-100 line-clamp-3">
                            {selectedSolution.description}
                          </p>
                        </div>
                      )}

                      {/* Contract Type & Dates */}
                      <div className="border-t border-blue-100 pt-3">
                        <span className="text-xs sm:text-sm font-semibold text-gray-600 block mb-2">Contract Details:</span>
                        <div className="grid grid-cols-2 gap-2 sm:gap-3 text-xs">
                          <div>
                            <span className="text-gray-600 text-xs block">Contract Type:</span>
                            <p className="font-semibold text-gray-900 truncate">{selectedSolution.contract_type}</p>
                          </div>
                          {selectedSolution.contract_type === "AMC" ? (
                            <>
                              <div>
                                <span className="text-gray-600 text-xs block">AMC Type:</span>
                                <p className="font-semibold text-gray-900 truncate">{selectedSolution.amc_type || "—"}</p>
                              </div>
                              <div>
                                <span className="text-gray-600 text-xs block">Start Date:</span>
                                <p className="font-semibold text-gray-900 truncate">{new Date(selectedSolution.amc_start_date).toLocaleDateString() || "—"}</p>
                              </div>
                              <div>
                                <span className="text-gray-600 text-xs block">End Date:</span>
                                <p className="font-semibold text-gray-900 truncate">{new Date(selectedSolution.amc_end_date).toLocaleDateString() || "—"}</p>
                              </div>
                            </>
                          ) : selectedSolution.contract_type === "Warranty" ? (
                            <>
                              <div>
                                <span className="text-gray-600 text-xs block">Start Date:</span>
                                <p className="font-semibold text-gray-900 truncate">{new Date(selectedSolution.warranty_start_date).toLocaleDateString() || "—"}</p>
                              </div>
                              <div>
                                <span className="text-gray-600 text-xs block">End Date:</span>
                                <p className="font-semibold text-gray-900 truncate">{new Date(selectedSolution.warranty_end_date).toLocaleDateString() || "—"}</p>
                              </div>
                            </>
                          ) : (
                            <div>
                              <span className="text-gray-600 text-xs block">Chargeable Type:</span>
                              <p className="font-semibold text-gray-900 truncate">{selectedSolution.chargeable_type || "—"}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* PRIORITY & SUPPORT MODE - MOBILE RESPONSIVE */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 mt-4 sm:mt-6">
                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">
                        Priority
                      </label>
                      <select
                        value={assignmentForm.priority}
                        onChange={(e) =>
                          setAssignmentForm({
                            ...assignmentForm,
                            priority: e.target.value,
                          })
                        }
                        className="w-full px-3 sm:px-4 py-2 sm:py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm sm:text-base"
                      >
                        <option>Low</option>
                        <option>Standard</option>
                        <option>Critical</option>
                      </select>
                    </div>

                    {/* SUPPORT MODE */}
                    <div>
                      <label className="block text-sm font-semibold text-gray-900 mb-2">
                        Support Mode
                      </label>
                      <select
                        value={assignmentForm.supportMode}
                        onChange={(e) =>
                          setAssignmentForm({
                            ...assignmentForm,
                            supportMode: e.target.value,
                          })
                        }
                        className="w-full px-3 sm:px-4 py-2 sm:py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm sm:text-base"
                      >
                        <option>Email</option>
                        <option>Phone</option>
                        <option>On-Site</option>
                        <option>Video Call</option>
                      </select>
                    </div>
                  </div>

                  {/* ASSIGN BUTTON - FULL WIDTH ON MOBILE */}
                  <button
                    onClick={handleAssign}
                    disabled={assigning || loadingSolutions}
                    className="mt-4 sm:mt-6 w-full bg-linear-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 disabled:from-gray-400 disabled:to-gray-400 text-white font-semibold py-2.5 sm:py-3 rounded-lg transition-all flex items-center justify-center gap-2 text-sm sm:text-base"
                  >
                    {assigning ? (
                      <>
                        <div className="animate-spin rounded-full h-4 sm:h-5 w-4 sm:w-5 border-b-2 border-white"></div>
                        Assigning...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 sm:h-5 w-4 sm:w-5" /> Confirm Assignment
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN - SIDEBAR */}
          <div className="lg:col-span-1">
            {/* QUICK INFO CARD */}
            <div className="bg-white rounded-lg sm:rounded-xl border border-slate-200 shadow-sm p-4 sm:p-6 mb-4 sm:mb-6">
              <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-3 sm:mb-4">
                Quick Info
              </h3>

              <div className="space-y-3 sm:space-y-4">
                {/* Status */}
                <div>
                  <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-1 sm:mb-2">
                    Status
                  </p>
                  <p className="text-xs sm:text-sm font-semibold">
                    <span
                      className={`px-2.5 sm:px-3 py-1 rounded-full text-xs font-semibold border ${STATUS_COLORS[ticket.status] || "bg-gray-100"}`}
                    >
                      {ticket.status}
                    </span>
                  </p>
                </div>

                {/* Priority */}
                <div>
                  <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-1 sm:mb-2">
                    Priority
                  </p>
                  <p className="text-xs sm:text-sm font-semibold">
                    <span
                      className={`px-2.5 sm:px-3 py-1 rounded-full text-xs font-semibold border ${PRIORITY_COLORS[ticket.priority] || "bg-gray-100"}`}
                    >
                      {ticket.priority || "Standard"}
                    </span>
                  </p>
                </div>

                {/* Ticket ID */}
                <div>
                  <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-1 sm:mb-2">
                    Ticket ID
                  </p>
                  <p className="text-xs sm:text-sm font-mono font-semibold text-gray-900 break-all">
                    {ticket.id}
                  </p>
                </div>

                {/* Created */}
                <div>
                  <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-1 sm:mb-2">
                    Created Date
                  </p>
                  <p className="text-xs sm:text-sm font-semibold text-gray-900">
                    {formatDate(ticket.created_at)}
                  </p>
                </div>

                {/* Attachments */}
                {hasProofs && (
                  <div>
                    <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide mb-1 sm:mb-2">
                      Attachments
                    </p>
                    <p className="text-xs sm:text-sm font-semibold text-blue-600">
                      {ticket.attachments.length} file
                      {ticket.attachments.length !== 1 ? "s" : ""}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* ACTIONS CARD */}
            <div className="bg-white rounded-lg sm:rounded-xl border border-slate-200 shadow-sm p-4 sm:p-6">
              <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-3 sm:mb-4">Actions</h3>
              <div className="space-y-2">
                <Link
                  to="/admin/tickets"
                  className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg font-semibold transition-all text-xs sm:text-sm"
                >
                  <ChevronLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Back to All Tickets
                </Link>
                {ticket.status !== "Closed" && (
                  <button
                    onClick={() => setIsCloseDialogOpen(true)}
                    className="w-full inline-flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg font-semibold transition-all text-xs sm:text-sm"
                  >
                    <XCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Close Ticket
                  </button>
                )}
                {hasProofs && (
                  <button
                    onClick={() => {
                      const url =
                        allProofImages[0]?.url ||
                        allProofImages[0]?.file_url;
                      if (url) window.open(url, "_blank");
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg font-semibold transition-all text-xs sm:text-sm"
                  >
                    <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> View First Proof
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* IMAGE MODAL - RESPONSIVE */}
      {selectedImage && (
        <div
          className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-3 sm:p-4"
          onClick={() => setSelectedImage(null)}
        >
          <div
            className="bg-white rounded-lg sm:rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-3">
              <h3 className="text-sm sm:text-lg font-bold text-gray-900 truncate">
                {selectedImage.file_name}
              </h3>
              <button
                onClick={() => setSelectedImage(null)}
                className="inline-flex items-center justify-center h-8 sm:h-10 w-8 sm:w-10 rounded-full hover:bg-gray-100 transition-colors shrink-0"
              >
                <X className="h-4 sm:h-5 w-4 sm:w-5 text-gray-600" />
              </button>
            </div>

            <div className="p-4 sm:p-6 flex items-center justify-center bg-gray-50">
              <img
                src={selectedImage.file_url}
                alt={selectedImage.file_name}
                className="max-w-full max-h-[calc(90vh-180px)] object-contain rounded-lg"
                onError={(e) => {
                  e.target.src =
                    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Crect fill='%23f3f4f6' width='400' height='400'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%239ca3af' font-family='system-ui' font-size='16'%3EImage not available%3C/text%3E%3C/svg%3E";
                }}
              />
            </div>

            <div className="border-t border-slate-200 px-4 sm:px-6 py-3 sm:py-4 bg-gray-50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
              <p className="text-xs sm:text-sm text-gray-600">
                Click outside or press ESC to close
              </p>
              <a
                href={selectedImage.url || selectedImage.file_url}
                download={selectedImage.file_name}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-3 sm:px-4 py-2 sm:py-2 rounded-lg font-semibold transition-all text-xs sm:text-sm whitespace-nowrap"
              >
                <Download className="h-3.5 sm:h-4 w-3.5 sm:w-4" /> Download
              </a>
            </div>
          </div>
        </div>
      )}

      {/* CLOSE TICKET DIALOG */}
      {isCloseDialogOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-3 sm:p-4"
          onClick={() => setIsCloseDialogOpen(false)}
        >
          <div
            className="bg-white rounded-lg sm:rounded-xl shadow-2xl max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            {/* HEADER */}
            <div className="border-b border-slate-200 px-4 sm:px-6 py-4 sm:py-5 flex items-center justify-between gap-3">
              <h3 className="text-lg sm:text-xl font-bold text-gray-900 flex items-center gap-2">
                <XCircle className="h-5 w-5 sm:h-6 sm:w-6 text-red-600" />
                Close Ticket
              </h3>
              <button
                onClick={() => setIsCloseDialogOpen(false)}
                className="inline-flex items-center justify-center h-8 w-8 rounded-full hover:bg-gray-100 transition-colors"
              >
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>

            {/* BODY */}
            <div className="px-4 sm:px-6 py-4 sm:py-6 space-y-4">
              <div>
                <p className="text-sm text-gray-600 mb-3">
                  Enter a comment about why this ticket is being closed. This comment will be visible to the customer and support engineer.
                </p>
                <textarea
                  value={closeComment}
                  onChange={(e) => setCloseComment(e.target.value)}
                  placeholder="e.g., Issue resolved by customer, no further action needed..."
                  rows="4"
                  className="w-full px-3 sm:px-4 py-2 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-sm sm:text-base resize-none"
                />
              </div>

              {/* WARNING NOTICE */}
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 sm:p-4 flex gap-3">
                <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-red-800">
                  <p className="font-semibold mb-1">Warning:</p>
                  <p>This will close the ticket for both admin and support engineer. A notification email will be sent to the customer.</p>
                </div>
              </div>
            </div>

            {/* FOOTER */}
            <div className="border-t border-slate-200 px-4 sm:px-6 py-3 sm:py-4 bg-gray-50 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3">
              <button
                onClick={() => setIsCloseDialogOpen(false)}
                disabled={isClosing}
                className="w-full sm:w-auto px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-semibold hover:bg-gray-50 transition-colors disabled:opacity-50 text-sm sm:text-base"
              >
                Cancel
              </button>
              <button
                onClick={handleCloseTicket}
                disabled={isClosing || !closeComment.trim()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg font-semibold transition-all text-sm sm:text-base"
              >
                {isClosing ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Closing...
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4" />
                    Close Ticket
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

