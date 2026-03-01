import { useEffect, useState } from "react";
import { assignSolutionToCustomer, getAllSolutions } from "../api/solution.api";
import { getCustomers } from "../api/customer.api";
import { useToast } from "../components/toast/usetoast";

export default function AdminCustomerSolutions() {
  const [customers, setCustomers] = useState([]);
  const [solutions, setSolutions] = useState([]);
  const [loading, setLoading] = useState(false);

  const [customerId, setCustomerId] = useState("");
  const [solutionId, setSolutionId] = useState("");
  const [poNumber, setPONumber] = useState("");
  const [contractType, setContractType] = useState("");

  // ✅ NEW: Description
  const [description, setDescription] = useState("");

  // AMC
  const [amcType, setAmcType] = useState("");
  const [amcStart, setAmcStart] = useState("");
  const [amcEnd, setAmcEnd] = useState("");

  // Warranty
  const [warrantyStart, setWarrantyStart] = useState("");
  const [warrantyEnd, setWarrantyEnd] = useState("");

  // Chargeable/Others
  const [chargeableType, setChargeableType] = useState("");

  const { showToast } = useToast();

  /* =========================
     RESET FORM
  ========================= */
  const resetForm = () => {
    setCustomerId("");
    setSolutionId("");
    setPONumber("");
    setDescription("");
    setAmcType("");
    setAmcStart("");
    setAmcEnd("");
    setWarrantyStart("");
    setWarrantyEnd("");
    setContractType("");
    setChargeableType("");
  };

  /* =========================
     LOAD DATA
  ========================= */
  useEffect(() => {
    getCustomers().then((r) => {
      const data = r.data;
      setCustomers(Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : []);
    });
    getAllSolutions().then((r) => setSolutions(r.data));
  }, []);

  /* =========================
     ASSIGN
  ========================= */
  const submit = async (e) => {
    e.preventDefault();

    if (!customerId || !solutionId || !poNumber || !contractType) {
      showToast("Please fill in all required fields", "error");
      return;
    }

    // ✅ VALIDATE DATE RANGES - NO REVERSE DATES
    if (contractType === "AMC") {
      if (amcStart && amcEnd) {
        const startDate = new Date(amcStart);
        const endDate = new Date(amcEnd);
        
        if (endDate < startDate) {
          showToast("AMC end date cannot be before start date", "error");
          return;
        }
      }
    }

    if (contractType === "Warranty") {
      if (warrantyStart && warrantyEnd) {
        const startDate = new Date(warrantyStart);
        const endDate = new Date(warrantyEnd);
        
        if (endDate < startDate) {
          showToast("Warranty end date cannot be before start date", "error");
          return;
        }
      }
    }

    try {
      setLoading(true);

      await assignSolutionToCustomer({
        customer_id: customerId,
        solution_id: solutionId,
        po_number: poNumber,
        contract_type: contractType,

        // ✅ SEND DESCRIPTION
        description,

        ...(contractType === "AMC" && {
          amc_type: amcType,
          amc_start_date: amcStart
            ? `${amcStart}T00:00:00Z`
            : null,
          amc_end_date: amcEnd
            ? `${amcEnd}T00:00:00Z`
            : null,
        }),

        ...(contractType === "Warranty" && {
          warranty_start_date: warrantyStart
            ? `${warrantyStart}T00:00:00Z`
            : null,
          warranty_end_date: warrantyEnd
            ? `${warrantyEnd}T00:00:00Z`
            : null,
        }),

        ...(contractType === "Others/Chargeable" && {
          chargeable_type: chargeableType,
        }),
      });

      showToast("Solution assigned successfully", "success");

      // ✅ RESET FORM AFTER SUCCESS
      resetForm();
    } catch (err) {
      showToast(err.response?.data?.error || "Assignment failed", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-4 sm:px-6 sm:py-6 md:px-8 md:py-8 pb-24 lg:pb-8">
      <div className="w-full max-w-3xl bg-white rounded-lg shadow-sm border border-gray-300 mx-auto">
        {/* Header */}
        <div className="px-4 py-6 sm:px-6 sm:py-8 border-b border-gray-200">
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
            Assign Solution to Customer
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-2">
            Configure and assign a solution to a customer
          </p>
        </div>

        {/* Form */}
        <div className="px-4 py-6 sm:px-6 sm:py-8">
          <form onSubmit={submit} className="space-y-4 sm:space-y-5">
            {/* CUSTOMER */}
            <div>
              <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">Select Customer</label>
              <select
                className="w-full border border-gray-300 rounded-lg p-2.5 sm:p-3 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
              >
                <option value="">Select Customer</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.email})
                  </option>
                ))}
              </select>
            </div>

            {/* SOLUTION */}
            <div>
              <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">Select Solution</label>
              <select
                className="w-full border border-gray-300 rounded-lg p-2.5 sm:p-3 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={solutionId}
                onChange={(e) => setSolutionId(e.target.value)}
              >
                <option value="">Select Solution</option>
                {solutions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>

            {/* PO NUMBER */}
            <div>
              <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">PO Number</label>
              <input
                type="text"
                placeholder="PO Number"
                className="w-full border border-gray-300 rounded-lg p-2.5 sm:p-3 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={poNumber}
                onChange={(e) => setPONumber(e.target.value)}
              />
            </div>

            {/* DESCRIPTION */}
            <div>
              <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">
                Assignment Description
              </label>
              <textarea
                placeholder="Add specific notes or terms for this customer assignment..."
                className="w-full border border-gray-300 rounded-lg p-2.5 sm:p-3 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none h-20 sm:h-24"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {/* CONTRACT TYPE */}
            <div>
              <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">Contract Type</label>
              <select
                className="w-full border border-gray-300 rounded-lg p-2.5 sm:p-3 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={contractType}
                onChange={(e) => setContractType(e.target.value)}
              >
                <option value="">Select Contract Type</option>
                <option value="AMC">AMC</option>
                <option value="Warranty">Warranty</option>
                <option value="Others/Chargeable">Others/Chargeable</option>
              </select>
            </div>

            {/* AMC FIELDS */}
            {contractType === "AMC" && (
              <div className="space-y-4 sm:space-y-5 animate-in fade-in slide-in-from-top-2 duration-300 mt-4 sm:mt-5 pt-4 sm:pt-5 border-t border-gray-200">
                <div>
                  <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">AMC Type</label>
                  <select
                    className="w-full border border-gray-300 rounded-lg p-2.5 sm:p-3 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={amcType}
                    onChange={(e) => setAmcType(e.target.value)}
                  >
                    <option value="">AMC Type</option>
                    <option value="Comprehensive">Comprehensive</option>
                    <option value="Non-Comprehensive">Non-Comprehensive</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">Start Date</label>
                    <input
                      type="date"
                      className="w-full border border-gray-300 rounded-lg p-2.5 sm:p-3 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      value={amcStart}
                      onChange={(e) => setAmcStart(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">End Date</label>
                    <input
                      type="date"
                      className="w-full border border-gray-300 rounded-lg p-2.5 sm:p-3 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      value={amcEnd}
                      onChange={(e) => setAmcEnd(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* WARRANTY FIELDS */}
            {contractType === "Warranty" && (
              <div className="space-y-4 sm:space-y-5 animate-in fade-in slide-in-from-top-2 duration-300 mt-4 sm:mt-5 pt-4 sm:pt-5 border-t border-gray-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">Warranty Start Date</label>
                    <input
                      type="date"
                      className="w-full border border-gray-300 rounded-lg p-2.5 sm:p-3 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      value={warrantyStart}
                      onChange={(e) => setWarrantyStart(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">Warranty End Date</label>
                    <input
                      type="date"
                      className="w-full border border-gray-300 rounded-lg p-2.5 sm:p-3 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      value={warrantyEnd}
                      onChange={(e) => setWarrantyEnd(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* CHARGEABLE/OTHERS FIELDS */}
            {contractType === "Others/Chargeable" && (
              <div className="space-y-4 sm:space-y-5 animate-in fade-in slide-in-from-top-2 duration-300 mt-4 sm:mt-5 pt-4 sm:pt-5 border-t border-gray-200">
                <div>
                  <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">Chargeable Type</label>
                  <select
                    className="w-full border border-gray-300 rounded-lg p-2.5 sm:p-3 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={chargeableType}
                    onChange={(e) => setChargeableType(e.target.value)}
                  >
                    <option value="">Select Type</option>
                    <option value="Chargeable">Chargeable</option>
                    <option value="Others">Others</option>
                  </select>
                </div>
              </div>
            )}

            {/* BUTTONS */}
            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-4 sm:pt-6 border-t border-gray-200">
              <button
                type="button"
                onClick={resetForm}
                className="w-full sm:flex-1 border border-gray-300 text-gray-700 font-semibold py-2.5 sm:py-3 rounded-lg hover:bg-gray-50 active:bg-gray-100 transition-colors text-xs sm:text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="w-full sm:flex-1 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold py-2.5 sm:py-3 rounded-lg disabled:opacity-60 disabled:cursor-not-allowed transition-colors text-xs sm:text-sm"
              >
                {loading ? "Assigning..." : "Assign Solution"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
