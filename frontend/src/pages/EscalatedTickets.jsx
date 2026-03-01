import { useEffect, useState } from "react";
import api from "../api/axios";
import { useToast } from "../components/toast/usetoast";

export default function EscalatedTickets() {
  const [tickets, setTickets] = useState([]);
  const { showToast } = useToast();

  useEffect(() => {
    api.get("/admin/escalations").then(res => setTickets(res.data)).catch(() => {
      showToast("Failed to load escalated tickets", "error");
    });
  }, [showToast]);

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-4 sm:px-6 sm:py-6 md:px-8 md:py-8">
      <div className="max-w-4xl mx-auto">
        <h2 className="text-xl sm:text-2xl md:text-3xl font-semibold mb-6 sm:mb-8 text-red-600">
          Escalated Tickets
        </h2>

        {tickets.length === 0 && (
          <div className="bg-white p-6 sm:p-8 rounded-lg border border-slate-300 shadow-sm text-sm sm:text-base text-gray-500">
            No escalated tickets.
          </div>
        )}

        <div className="space-y-3 sm:space-y-4">
          {tickets.map(t => (
            <div key={t.id} className="bg-white p-4 sm:p-6 rounded-lg border-l-4 border-red-500 shadow-sm hover:shadow-md transition-shadow">
              <p className="text-base sm:text-lg font-semibold text-gray-900 mb-2">{t.title}</p>
              <p className="text-sm sm:text-base text-gray-600">
                Status: <span className="font-semibold text-gray-900">{t.status}</span>
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
