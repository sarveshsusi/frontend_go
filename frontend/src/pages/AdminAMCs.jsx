import { useEffect, useState } from "react";
import { getAdminAMCs } from "../api/amc.api";
import { useToast } from "../components/toast/usetoast";

export default function AdminAMCs() {
  const [amcs, setAmcs] = useState([]);
  const { showToast } = useToast();

  useEffect(() => {
    getAdminAMCs().then(res => setAmcs(res.data)).catch(() => {
      showToast("Failed to load AMC contracts", "error");
    });
  }, [showToast]);

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-4 sm:px-6 sm:py-6 md:px-8 md:py-8">
      <div className="max-w-4xl mx-auto">
        <h2 className="text-xl sm:text-2xl md:text-3xl font-semibold mb-6 sm:mb-8">AMC Contracts</h2>

        {amcs.length === 0 && (
          <div className="bg-white p-6 sm:p-8 rounded-lg border border-slate-300 shadow-sm text-sm sm:text-base text-gray-500">
            No AMC contracts available.
          </div>
        )}

        <div className="space-y-3 sm:space-y-4">
          {amcs.map(a => (
            <div key={a.id} className="bg-white p-4 sm:p-6 rounded-lg border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="space-y-2 text-sm sm:text-base">
                <p className="text-gray-600">
                  Start: <span className="font-semibold text-gray-900">{a.start_date}</span>
                </p>
                <p className="text-gray-600">
                  End: <span className="font-semibold text-gray-900">{a.end_date}</span>
                </p>
                <p className="text-gray-600">
                  Status: <span className="font-semibold text-gray-900">{a.status}</span>
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
