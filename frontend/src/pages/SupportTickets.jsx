import { useEffect, useState } from "react";
import {
  getSupportTickets,
  startTicket,
  closeTicket,
} from "../api/ticket.api";
import api from "../api/axios";
import { useToast } from "../components/toast/usetoast";
import { SkeletonTicketsPage } from "../components/skeleton/Skeleton";

/* ======================================================
   SUPPORT: MY TICKETS
====================================================== */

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

export default function SupportTickets() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  /* ======================
     LOAD MY TICKETS
  ====================== */
  const loadTickets = async () => {
    setLoading(true);
    try {
      const res = await getSupportTickets();
      setTickets(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message || "Failed to load tickets";
      console.error("Error loading tickets:", {
        status: err.response?.status,
        data: err.response?.data,
        message: err.message,
      });
      showToast(errorMsg, "error");
      setTickets([]);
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

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-4 sm:px-6 sm:py-6 md:px-8 md:py-8 pb-24 lg:pb-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <h1 className="text-xl sm:text-2xl md:text-3xl font-semibold">My Assigned Tickets</h1>

      {tickets.length === 0 && (
        <div className="bg-white p-6 sm:p-8 rounded-lg border border-slate-300 shadow-sm text-sm sm:text-base text-gray-500">
          No tickets assigned to you yet.
        </div>
      )}

      <div className="space-y-3 sm:space-y-4">
        {tickets.map((ticket) => (
          <TicketRow
            key={ticket.id}
            ticket={ticket}
            refresh={loadTickets}
          />
        ))}
      </div>
    </div>
    </div>
  );
}

/* ======================================================
   SINGLE TICKET ROW
====================================================== */

function TicketRow({ ticket, refresh }) {
  const { showToast } = useToast();
  const isInProgress =
  ticket.status === "IN_PROGRESS" ||
  ticket.status === "In Progress";
  const [proof, setProof] = useState(null);
  const [supportComment, setSupportComment] = useState("");
  const [starting, setStarting] = useState(false);
  const [closing, setClosing] = useState(false);

  /* ======================
     START TICKET
  ====================== */
  const handleStart = async () => {
    setStarting(true);
    try {
      await startTicket(ticket.id);
      showToast("Ticket started successfully", "success");
      refresh();
    } catch (err) {
      showToast(err.response?.data?.error || "Failed to start ticket", "error");
    } finally {
      setStarting(false);
    }
  };

  /* ======================
     CLOSE TICKET
  ====================== */
  const handleClose = async () => {
    if (!proof) {
      showToast("Proof image is required", "error");
      return;
    }

    if (!supportComment.trim()) {
      showToast("Support comment is required", "error");
      return;
    }

    setClosing(true);
    try {
      // 1. Upload image to backend (S3) with compression
      const uploadFormData = new FormData();
      uploadFormData.append("file", proof);

      console.log("Uploading image to backend S3...");

      const uploadRes = await api.post(
        "/upload/proof",
        uploadFormData
        // Don't override headers - let axios add Authorization automatically
      );

      const imageURL = uploadRes.data.url;
      console.log("Image uploaded successfully:", imageURL);

      // 2. Send URL to backend to store reference
      await closeTicket(ticket.id, {
        proof_url: imageURL,
        support_comment: supportComment,
      });

      showToast("Ticket closed successfully", "success");
      refresh();
    } catch (err) {
      console.error("Upload error:", err);
      showToast(err.response?.data?.error || "Failed to close ticket", "error");
    } finally {
      setClosing(false);
    }
  };

  return (
    <div className="bg-white p-4 sm:p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
        <h2 className="text-base sm:text-lg font-semibold text-gray-900 flex-1">{ticket.title}</h2>
        {ticket.priority && (
          <span className="text-xs sm:text-sm font-semibold text-green-600 bg-green-50 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded whitespace-nowrap border border-green-300">
            SLA: {calculateSLAHours(ticket.priority) / 24} days
          </span>
        )}
      </div>

      <p className="text-sm sm:text-base text-gray-600">{ticket.description}</p>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pt-2 border-t border-slate-200">
        <span className={`text-xs sm:text-sm px-3 py-1.5 rounded font-medium ${statusColor(ticket.status)}`}>
          {ticket.status}
        </span>

        {/* ACTIONS */}
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          {ticket.status === "Assigned" && (
            <button
              onClick={handleStart}
              disabled={starting}
              className="flex-1 sm:flex-none bg-blue-600 text-white px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg text-sm font-semibold
                         hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {starting ? "Starting..." : "Start Ticket"}
            </button>
          )}

          {isInProgress && (
            <div className="w-full space-y-3">
              <div>
                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                  Proof Image *
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setProof(e.target.files?.[0] || null)}
                  className="text-xs sm:text-sm w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                  Support Comment *
                </label>
                <textarea
                  value={supportComment}
                  onChange={(e) => setSupportComment(e.target.value)}
                  placeholder="Explain the issue resolution..."
                  className="text-xs sm:text-sm w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-vertical"
                  rows="3"
                />
              </div>

              <button
                onClick={handleClose}
                disabled={closing || !proof || !supportComment.trim()}
                className="w-full bg-green-600 text-white px-4 py-2 sm:py-2.5 rounded-lg text-sm font-semibold
                           hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {closing ? "Closing..." : "Close Ticket"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ======================================================
   STATUS COLORS
====================================================== */

function statusColor(status) {
  switch (status) {
    case "Open":
      return "bg-blue-100 text-blue-800";
    case "Assigned":
      return "bg-yellow-100 text-yellow-800";
    case "In Progress":
      return "bg-purple-100 text-purple-800";
    case "Closed":
      return "bg-green-100 text-green-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
}
