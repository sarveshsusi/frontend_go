import { useAuth } from "../auth/useAuth";
import {
  startTicket,
  closeTicket,
  submitFeedback,
} from "../api/ticket.api";
import api from "../api/axios";
import { useState } from "react";
import Modal from "../components/Modal/Modal";

export default function TicketDetail({ ticket, onUpdate }) {
  const { user } = useAuth();
  const [proof, setProof] = useState(null);
  const [supportComment, setSupportComment] = useState("");
  const [uploading, setUploading] = useState(false);
  const [rating, setRating] = useState(null);

  // ✅ Modal State
  const [modal, setModal] = useState({
    isOpen: false,
    title: "",
    message: "",
    type: "info",
    onConfirm: null,
  });

  const showModal = (title, message, type = "info", onConfirm = null) => {
    setModal({
      isOpen: true,
      title,
      message,
      type,
      onConfirm: onConfirm || (() => setModal({ ...modal, isOpen: false })),
    });
  };

  const closeModal = () => {
    setModal({ ...modal, isOpen: false });
  };

  /* =====================
     SUPPORT: START
  ====================== */
  const handleStart = async () => {
    try {
      await startTicket(ticket.id);
      onUpdate?.();
    } catch {
      showModal("Error", "Failed to start ticket", "error");
    }
  };

  /* =====================
     SUPPORT: CLOSE
  ====================== */
  const handleSupportClose = async () => {
    if (!proof) {
      showModal("Missing Information", "Proof image is required", "warning");
      return;
    }

    if (!supportComment.trim()) {
      showModal("Missing Information", "Support comment is required", "warning");
      return;
    }

    setUploading(true);
    try {
      // 1. Upload image to backend (S3) with compression
      const uploadFormData = new FormData();
      uploadFormData.append("file", proof);

      console.log("Uploading image to backend S3...");

      const uploadRes = await api.post(
        "/upload/proof",
        uploadFormData
      );

      const imageURL = uploadRes.data.url;
      console.log("Image uploaded successfully:", imageURL);

      // 2. Send URL to backend to store reference
      await closeTicket(ticket.id, {
        proof_url: imageURL,
        support_comment: supportComment,
      });

      onUpdate?.();
      showModal("Success", "Ticket closed successfully", "success", () => {
        closeModal();
        onUpdate?.();
      });
    } catch (err) {
      console.error("Upload error:", err);
      showModal("Error", err.response?.data?.error || "Failed to close ticket", "error");
    } finally {
      setUploading(false);
    }
  };

  /* =====================
     CUSTOMER: FEEDBACK
  ====================== */
  const handleFeedbackSubmit = async () => {
    if (!rating) {
      showModal("Missing Information", "Please select a rating", "warning");
      return;
    }

    try {
      await submitFeedback(ticket.id, {
        rating,
        comment: "",
      });
      showModal("Thank You", "Thank you for your feedback!", "success", () => {
        closeModal();
        onUpdate?.();
      });
    } catch {
      showModal("Error", "Failed to submit feedback", "error");
    }
  };

  return (
    <div className="bg-white p-3 sm:p-4 md:p-5 rounded-xl shadow space-y-3 sm:space-y-4">
      {/* Ticket Header */}
      <div>
        <h3 className="font-semibold text-base sm:text-lg md:text-xl">{ticket.title}</h3>
        <p className="text-xs sm:text-sm text-gray-600 mt-1">{ticket.description}</p>
      </div>

      {/* Ticket Status Overview - Inline Mini Stepper */}
      <div className="bg-gray-50 p-2 sm:p-3 md:p-4 rounded-lg border border-gray-200 overflow-x-auto">
        <p className="text-xs font-semibold text-gray-700 mb-2 sm:mb-3 whitespace-nowrap">TICKET STATUS FLOW</p>
        <div className="flex items-center gap-0.5 pb-2 overflow-x-auto">
          {[
            { status: 'Open', color: 'bg-orange-500' },
            { status: 'Assigned', color: 'bg-purple-500' },
            { status: 'In Progress', color: 'bg-blue-500' },
            { status: 'Closed', color: 'bg-green-500' }
          ].map((step, idx) => (
            <div key={step.status} className="flex items-center shrink-0">
              <div className={`
                h-7 w-7 sm:h-8 sm:w-8 rounded-full flex items-center justify-center text-white text-xs font-bold
                ${ticket.status === step.status ? step.color : 'bg-gray-300'}
                ${['Open', 'Assigned', 'In Progress'].includes(ticket.status) && 
                  ['Open', 'Assigned', 'In Progress'].indexOf(ticket.status) >= idx ? step.color : ''}
              `}>
                {idx + 1}
              </div>
              {idx < 3 && <div className="w-2 h-0.5 bg-gray-300 mx-0.5 shrink-0" />}
            </div>
          ))}
        </div>
        <p className="text-xs sm:text-sm font-semibold text-gray-900 mt-2">Current: <span className="text-blue-600">{ticket.status}</span></p>
      </div>

      <div className="text-xs sm:text-sm text-gray-500">
        Status: <span className="font-medium">{ticket.status}</span>
      </div>

      {/* =====================
          SUPPORT ENGINEER INFO (for customers)
      ====================== */}
      {user.role === "customer" && ticket.support_engineer && (
        <div className="bg-blue-50 p-2 sm:p-3 md:p-4 rounded-lg border border-blue-200">
          <p className="text-xs sm:text-sm font-semibold text-gray-700 mb-2 sm:mb-3">Assigned Support Engineer:</p>
          <div className="space-y-1 sm:space-y-2 text-xs sm:text-sm text-gray-700">
            <p>
              <span className="font-medium">Name:</span> {ticket.support_engineer.user?.name || "N/A"}
            </p>
            <p>
              <span className="font-medium">Email:</span> {ticket.support_engineer.user?.email || "N/A"}
            </p>
            <p>
              <span className="font-medium">Phone:</span> {ticket.support_engineer.phone || "N/A"}
            </p>
            {ticket.support_engineer.designation && (
              <p>
                <span className="font-medium">Designation:</span> {ticket.support_engineer.designation}
              </p>
            )}
          </div>
        </div>
      )}

      {/* =====================
          SUPPORT ACTIONS
      ====================== */}
      {user.role === "support" && (
        <div className="mt-2 sm:mt-3 space-y-2">
          {ticket.status === "Assigned" && (
            <button
              onClick={handleStart}
              className="w-full bg-blue-600 text-white px-4 py-2 rounded text-xs sm:text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              Start Work
            </button>
          )}

          {ticket.status === "In Progress" && (
            <div className="space-y-2 sm:space-y-3">
              <div>
                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                  Proof Image *
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setProof(e.target.files[0])}
                  className="text-xs sm:text-sm border border-gray-300 rounded px-3 py-2 w-full"
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                  Support Comment *
                </label>
                <textarea
                  value={supportComment}
                  onChange={(e) => setSupportComment(e.target.value)}
                  placeholder="Enter your support comment explaining the resolution..."
                  className="text-xs sm:text-sm border border-gray-300 rounded px-3 py-2 w-full resize-vertical"
                  rows="3"
                />
              </div>

              <button
                onClick={handleSupportClose}
                disabled={uploading || !proof || !supportComment.trim()}
                className="w-full bg-green-600 text-white px-4 py-2 rounded text-xs sm:text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-green-700 transition-colors"
              >
                {uploading ? "Closing..." : "Close Ticket"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* =====================
          CUSTOMER FEEDBACK
      ====================== */}
      {user.role === "customer" && ticket.status === "Closed" && (
        <div className="mt-2 sm:mt-3 space-y-2 sm:space-y-3">
          <p className="text-xs sm:text-sm font-medium">Rate our service</p>

          <div className="flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                onClick={() => setRating(star)}
                className={`px-2 sm:px-3 py-1 sm:py-2 border rounded text-xs sm:text-sm font-medium transition-colors ${
                  rating === star
                    ? "bg-yellow-400 text-white border-yellow-400"
                    : "border-gray-300 hover:bg-yellow-100"
                }`}
              >
                ⭐ {star}
              </button>
            ))}
          </div>

          <button
            onClick={handleFeedbackSubmit}
            className="w-full bg-blue-600 text-white px-4 py-2 rounded text-xs sm:text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            Submit Feedback
          </button>
        </div>
      )}

      {/* ✅ Modal Component */}
      <Modal
        isOpen={modal.isOpen}
        title={modal.title}
        message={modal.message}
        type={modal.type}
        onClose={closeModal}
        onConfirm={modal.onConfirm}
        confirmText="OK"
      />
    </div>
  );
}
