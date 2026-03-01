import { useEffect, useState } from "react";
import { adminCreateTicket } from "../api/ticket.api";
import { getCustomers } from "../api/customer.api";
import api from "../api/axios";
import { useToast } from "../components/toast/usetoast";
import Modal from "../components/Modal/Modal";

export default function AdminCreateTicket() {
  const [customers, setCustomers] = useState([]);
  const [customerSolutions, setCustomerSolutions] = useState([]);
  const [engineers, setEngineers] = useState([]);
  const { showToast } = useToast();

  // ✅ Modal State
  const [modal, setModal] = useState({
    isOpen: false,
    title: "",
    message: "",
    type: "info",
    onConfirm: null,
    showCancel: false,
    confirmText: "OK",
    cancelText: "Cancel",
  });

  const showModal = (title, message, type = "info", onConfirm = null, showCancel = false, confirmText = "OK", cancelText = "Cancel") => {
    setModal({
      isOpen: true,
      title,
      message,
      type,
      onConfirm: onConfirm || (() => setModal({ ...modal, isOpen: false })),
      showCancel,
      confirmText,
      cancelText,
    });
  };

  const closeModal = () => {
    setModal({ ...modal, isOpen: false });
  };

  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [selectedCustomerSolution, setSelectedCustomerSolution] = useState("");
  const [selectedPODetails, setSelectedPODetails] = useState(null);
  const [selectedEngineer, setSelectedEngineer] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("Standard");
  const [supportMode, setSupportMode] = useState("Remote");

  const [loadingSolutions, setLoadingSolutions] = useState(false);
  const [loadingSubmit, setLoadingSubmit] = useState(false);

  /* =========================
     LOAD CUSTOMERS
  ========================= */
  useEffect(() => {
    getCustomers()
      .then((res) => {
        const data = res.data;
        console.log("Customers loaded - Full response:", data);
        
        // Handle both array and nested data structure
        const custData = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
        console.log("Customers array:", custData);
        
        // Debug first customer
        if (custData.length > 0) {
          const firstCust = custData[0];
          console.log("First customer debug:");
          console.log("  - id:", firstCust.id);
          console.log("  - name:", firstCust.name);
          console.log("  - email:", firstCust.email);
          console.log("  - company:", firstCust.company);
          console.log("  - company?.name:", firstCust.company?.name);
          console.log("  - company_name:", firstCust.company_name);
          console.log("  - Full object:", JSON.stringify(firstCust, null, 2));
        }
        
        setCustomers(custData);
      })
      
      .catch((err) => {
        console.error("Failed to load customers:", err);
        setCustomers([]);
      });
  }, []);

  /* =========================
     LOAD SUPPORT ENGINEERS
  ========================= */
  useEffect(() => {
    console.log("🔄 Fetching from endpoint: /admin/support-engineers");
    api
      .get("/admin/support-engineers")
      .then((res) => {
        console.log("✅ API Response received for /admin/support-engineers");
        console.log("Full response object:", res);
        console.log("Response data:", res.data);
        console.log("Response status:", res.status);
        console.log("Response config URL:", res.config?.url);
        
        // Handle both array and nested data structure
        const engData = Array.isArray(res.data) ? res.data : res.data?.data || [];
        console.log("Engineers array:", engData);
        
        // Check if we got customer data instead of engineers
        if (engData.length > 0) {
          const firstItem = engData[0];
          console.log("First item type check:");
          console.log("  - Has 'address'?", !!firstItem.address);
          console.log("  - Has 'phone'?", !!firstItem.phone);
          console.log("  - Has 'designation'?", !!firstItem.designation);
          console.log("  - Has 'user_id'?", !!firstItem.user_id);
          console.log("  - Has 'contact_person'?", !!firstItem.contact_person);
          
          if (firstItem.address && !firstItem.designation) {
            console.error("❌ ERROR: Got Customer data instead of Engineer data!");
            console.error("First item:", firstItem);
          }
        }
        
        setEngineers(engData);
      })
      .catch((err) => {
        console.error("❌ Failed to load engineers:", err);
        console.error("Error response:", err.response);
        setEngineers([]);
      });
  }, []);

  /* =========================
     LOAD CUSTOMER SOLUTIONS
  ========================= */
  useEffect(() => {
    if (!selectedCustomer) {
      setCustomerSolutions([]);
      setSelectedCustomerSolution("");
      setSelectedPODetails(null);
      return;
    }

    const fetchSolutions = async () => {
      try {
        setLoadingSolutions(true);
        const res = await api.get(`/admin/customers/${selectedCustomer}/solutions`);
        setCustomerSolutions(Array.isArray(res.data) ? res.data : []);
      } catch {
        setCustomerSolutions([]);
      } finally {
        setLoadingSolutions(false);
      }
    };

    fetchSolutions();
  }, [selectedCustomer]);

  /* =========================
     HANDLE SOLUTION SELECT
  ========================= */
  const handleSolutionChange = (solutionId) => {
    setSelectedCustomerSolution(solutionId);

    const cs = customerSolutions.find((s) => s.id === solutionId);
    setSelectedPODetails(cs || null);
  };

  /* =========================
     CHECK IF AMC/WARRANTY EXPIRED
  ========================= */
  const checkContractExpiry = (poDetails) => {
    if (!poDetails) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let expiryDate = null;
    let contractType = null;

    if (poDetails.contract_type === "AMC" && poDetails.amc_end_date) {
      expiryDate = new Date(poDetails.amc_end_date);
      contractType = `AMC (${poDetails.amc_type})`;
    } else if (poDetails.contract_type === "Warranty" && poDetails.warranty_end_date) {
      expiryDate = new Date(poDetails.warranty_end_date);
      contractType = "Warranty";
    } else if (poDetails.contract_type === "Others/Chargeable") {
      // Others/Chargeable doesn't have expiry
      return null;
    }

    if (!expiryDate) return null;

    expiryDate.setHours(0, 0, 0, 0);

    if (expiryDate < today) {
      return {
        isExpired: true,
        contractType,
        expiryDate: expiryDate.toLocaleDateString(),
        poNumber: poDetails.po_number,
        solution: poDetails.solution?.title,
      };
    }

    return null;
  };

  /* =========================
     SUBMIT
  ========================= */
  const submit = async (e) => {
    e.preventDefault();

    if (!selectedCustomer || !selectedCustomerSolution) {
      showModal("Missing Information", "Please select customer and solution", "warning");
      return;
    }

    if (!selectedEngineer) {
      showToast("Please assign an engineer", "error");
      return;
    }

    if (!title.trim() || !description.trim()) {
      showToast("Title and description are required", "error");
      return;
    }

    // ✅ CHECK IF CONTRACT IS EXPIRED
    const expiryInfo = checkContractExpiry(selectedPODetails);
    if (expiryInfo?.isExpired) {
      showModal(
        "⚠️ Contract Expired",
        `<div class="text-left space-y-2">
          <p><strong>Contract Type:</strong> ${expiryInfo.contractType}</p>
          <p><strong>Expired Date:</strong> ${expiryInfo.expiryDate}</p>
          <p><strong>PO Number:</strong> ${expiryInfo.poNumber}</p>
          ${expiryInfo.solution ? `<p><strong>Solution:</strong> ${expiryInfo.solution}</p>` : ""}
          <p class="text-red-600 font-semibold mt-3">This contract has expired. Do you want to proceed anyway?</p>
        </div>`,
        "warning",
        async () => {
          // User confirmed to proceed despite expiry
          setLoadingSubmit(true);
          try {
            await adminCreateTicket({
              customer_id: selectedCustomer,
              customer_solution_id: selectedCustomerSolution,
              title: title.trim(),
              description: description.trim(),
              priority,
              support_mode: supportMode,
              engineer_id: selectedEngineer,
            });

            showToast("Ticket created successfully (contract expired)", "success");
            setTitle("");
            setDescription("");
            setSelectedCustomerSolution("");
            setSelectedPODetails(null);
            setSelectedEngineer("");
            closeModal();
          } catch (err) {
            showToast(err.response?.data?.error || "Ticket creation failed", "error");
          } finally {
            setLoadingSubmit(false);
          }
        },
        true, // showCancel
        "Proceed Anyway", // confirmText
        "Cancel" // cancelText
      );
      return;
    }

    setLoadingSubmit(true);
    try {
      await adminCreateTicket({
        customer_id: selectedCustomer,
        customer_solution_id: selectedCustomerSolution,
        title: title.trim(),
        description: description.trim(),
        priority,
        support_mode: supportMode,
        engineer_id: selectedEngineer, // ✅ REQUIRED
      });

      showToast("Ticket created successfully", "success");
      
      setTitle("");
      setDescription("");
      setSelectedCustomerSolution("");
      setSelectedPODetails(null);
      setSelectedEngineer("");
    } catch (err) {
      showToast(err.response?.data?.error || "Ticket creation failed", "error");
    } finally {
      setLoadingSubmit(false);
    }
  };

  /* =========================
     UI
  ========================= */
  return (
    <div className="min-h-screen bg-gray-50 px-4 py-4 sm:px-6 sm:py-6 md:px-8 md:py-8 pb-24 lg:pb-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-xl sm:text-2xl md:text-3xl font-bold mb-6 sm:mb-8">Create Ticket (Admin)</h1>

        <form onSubmit={submit} className="bg-white rounded-lg border border-slate-300 p-6 sm:p-8 shadow-sm">
          <div className="space-y-4 sm:space-y-5">
            {/* CUSTOMER */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Select Customer</label>
              <select
                className="w-full border border-slate-300 rounded-lg px-4 py-2.5 sm:py-3 text-sm sm:text-base bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-slate-50"
                value={selectedCustomer}
                onChange={(e) => setSelectedCustomer(e.target.value)}
                required
              >
                <option value="">Select Customer</option>
                {customers.map((c) => {
                  // Get company name with multiple fallbacks
                  const companyName = c.company?.name || c.company_name || c.name || "Unknown";
                  return (
                    <option key={c.id} value={c.id}>
                      {c.name} - {companyName} ({c.email})
                    </option>
                  );
                })}
              </select>
            </div>

            {/* SOLUTION / PO */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Select Solution / PO</label>
              <select
                className="w-full border border-slate-300 rounded-lg px-4 py-2.5 sm:py-3 text-sm sm:text-base bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-slate-50"
                value={selectedCustomerSolution}
                onChange={(e) => handleSolutionChange(e.target.value)}
                disabled={!selectedCustomer || loadingSolutions}
                required
              >
                <option value="">
                  {loadingSolutions ? "Loading solutions..." : "Select Solution / PO"}
                </option>

                {customerSolutions.map((cs, index) => (
                  <option
                    key={cs.id ?? `${cs.customer_id}-${cs.solution_id}-${index}`}
                    value={cs.id}
                  >
                    PO: {cs.po_number} - {cs.solution?.title || 'Solution'} ({cs.contract_type})
                  </option>
                ))}
              </select>
            </div>

            {/* CONTRACT TYPE & PO DETAILS DISPLAY */}
            {selectedPODetails && (
              <div className={`border rounded-lg p-4 space-y-3 ${
                checkContractExpiry(selectedPODetails)?.isExpired
                  ? "bg-red-50 border-red-200"
                  : "bg-blue-50 border-blue-200"
              }`}>
                {/* Expiry Warning Banner */}
                {checkContractExpiry(selectedPODetails)?.isExpired && (
                  <div className="bg-red-100 border border-red-300 rounded p-3 mb-2">
                    <p className="text-red-800 font-semibold flex items-center gap-2">
                      <span className="text-lg">⚠️</span>
                      Contract Expired
                    </p>
                    <p className="text-red-700 text-xs mt-1">
                      Expired on: {checkContractExpiry(selectedPODetails).expiryDate}
                    </p>
                  </div>
                )}

                {/* Contract Type */}
                <div className="flex items-center justify-between">
                  <span className={`text-sm font-medium ${
                    checkContractExpiry(selectedPODetails)?.isExpired
                      ? "text-red-700"
                      : "text-slate-700"
                  }`}>Contract Type:</span>
                  <span className={`text-sm font-semibold ${
                    checkContractExpiry(selectedPODetails)?.isExpired
                      ? "text-red-700"
                      : "text-blue-700"
                  }`}>
                    {selectedPODetails.contract_type}
                    {selectedPODetails.amc_type && ` (${selectedPODetails.amc_type})`}
                    {selectedPODetails.chargeable_type && ` (${selectedPODetails.chargeable_type})`}
                  </span>
                </div>

                {/* PO Number */}
                <div className={`flex items-center justify-between border-t pt-3 ${
                  checkContractExpiry(selectedPODetails)?.isExpired
                    ? "border-red-100"
                    : "border-blue-100"
                }`}>
                  <span className={`text-sm font-medium ${
                    checkContractExpiry(selectedPODetails)?.isExpired
                      ? "text-red-700"
                      : "text-slate-700"
                  }`}>PO Number:</span>
                  <span className={`text-sm font-semibold ${
                    checkContractExpiry(selectedPODetails)?.isExpired
                      ? "text-red-700"
                      : "text-blue-700"
                  }`}>{selectedPODetails.po_number}</span>
                </div>

                {/* Solution Name */}
                {selectedPODetails.solution?.title && (
                  <div className={`border-t pt-3 ${
                    checkContractExpiry(selectedPODetails)?.isExpired
                      ? "border-red-100"
                      : "border-blue-100"
                  }`}>
                    <span className={`text-sm font-medium ${
                      checkContractExpiry(selectedPODetails)?.isExpired
                        ? "text-red-700"
                        : "text-slate-700"
                    }`}>Solution:</span>
                    <p className={`text-sm mt-1 font-semibold ${
                      checkContractExpiry(selectedPODetails)?.isExpired
                        ? "text-red-700"
                        : "text-slate-700"
                    }`}>{selectedPODetails.solution.title}</p>
                  </div>
                )}

                {/* PO Description */}
                {selectedPODetails.description && (
                  <div className={`border-t pt-3 ${
                    checkContractExpiry(selectedPODetails)?.isExpired
                      ? "border-red-100"
                      : "border-blue-100"
                  }`}>
                    <span className={`text-sm font-medium block mb-1 ${
                      checkContractExpiry(selectedPODetails)?.isExpired
                        ? "text-red-700"
                        : "text-slate-700"
                    }`}>Description:</span>
                    <p className={`text-sm rounded px-3 py-2 border ${
                      checkContractExpiry(selectedPODetails)?.isExpired
                        ? "bg-white border-red-100 text-red-700"
                        : "bg-white border-blue-100 text-slate-700"
                    }`}>
                      {selectedPODetails.description}
                    </p>
                  </div>
                )}

                {/* Expiry Dates */}
                {selectedPODetails.contract_type === "AMC" && selectedPODetails.amc_end_date && (
                  <div className={`border-t pt-3 text-sm ${
                    checkContractExpiry(selectedPODetails)?.isExpired
                      ? "border-red-100"
                      : "border-blue-100"
                  }`}>
                    <p className={`${
                      checkContractExpiry(selectedPODetails)?.isExpired
                        ? "text-red-700"
                        : "text-slate-700"
                    }`}>
                      <strong>AMC Period:</strong> {new Date(selectedPODetails.amc_start_date).toLocaleDateString()} to {new Date(selectedPODetails.amc_end_date).toLocaleDateString()}
                    </p>
                  </div>
                )}

                {selectedPODetails.contract_type === "Warranty" && selectedPODetails.warranty_end_date && (
                  <div className={`border-t pt-3 text-sm ${
                    checkContractExpiry(selectedPODetails)?.isExpired
                      ? "border-red-100"
                      : "border-blue-100"
                  }`}>
                    <p className={`${
                      checkContractExpiry(selectedPODetails)?.isExpired
                        ? "text-red-700"
                        : "text-slate-700"
                    }`}>
                      <strong>Warranty Period:</strong> {new Date(selectedPODetails.warranty_start_date).toLocaleDateString()} to {new Date(selectedPODetails.warranty_end_date).toLocaleDateString()}
                    </p>
                  </div>
                )}
              </div>
            )}

            {!loadingSolutions &&
              selectedCustomer &&
              customerSolutions.length === 0 && (
                <p className="text-xs sm:text-sm text-red-600 bg-red-50 border border-red-200 px-4 py-2 rounded-lg">
                  No solutions assigned to this customer
                </p>
              )}

            {/* TITLE */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Issue Title</label>
              <input
                className="w-full border border-slate-300 rounded-lg px-4 py-2.5 sm:py-3 text-sm sm:text-base placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-slate-50"
                placeholder="Brief title of the issue"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                disabled={!selectedCustomer || !selectedCustomerSolution}
              />
            </div>

            {/* DESCRIPTION */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Description</label>
              <textarea
                className="w-full border border-slate-300 rounded-lg px-4 py-2.5 sm:py-3 text-sm sm:text-base placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-slate-50 resize-none min-h-28 sm:min-h-32"
                placeholder="Describe the issue in detail"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                disabled={!selectedCustomer || !selectedCustomerSolution}
              />
            </div>

            {/* PRIORITY */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Priority</label>
              <select
                className="w-full border border-slate-300 rounded-lg px-4 py-2.5 sm:py-3 text-sm sm:text-base bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="Low">Low</option>
                <option value="Standard">Standard</option>
                <option value="Critical">Critical</option>
              </select>
            </div>

            {/* SUPPORT MODE */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Support Mode</label>
              <select
                className="w-full border border-slate-300 rounded-lg px-4 py-2.5 sm:py-3 text-sm sm:text-base bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={supportMode}
                onChange={(e) => setSupportMode(e.target.value)}
              >
                <option value="Remote">Remote</option>
                <option value="On-site">On-site</option>
                <option value="Phone">Phone</option>
              </select>
            </div>

            {/* ENGINEER */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Assign Engineer</label>
              <select
                className="w-full border border-slate-300 rounded-lg px-4 py-2.5 sm:py-3 text-sm sm:text-base bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-slate-50"
                value={selectedEngineer}
                onChange={(e) => setSelectedEngineer(e.target.value)}
                required
              >
                <option value="">Select Engineer</option>
                {engineers.map((e) => {
                  // Fallback to email if name is empty
                  const engineerName = (e.user?.name || e.name || e.user?.email || e.email || "Unknown").trim() || (e.user?.email || e.email || "Unknown");
                  const engineerEmail = e.user?.email || e.email || "N/A";
                  return (
                    <option key={e.id} value={e.id}>
                      {engineerName} ({engineerEmail})
                    </option>
                  );
                })}
              </select>
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 sm:py-3 rounded-lg text-sm sm:text-base font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              disabled={!selectedCustomer || !selectedCustomerSolution || !selectedEngineer || loadingSubmit}
            >
              {loadingSubmit ? "Creating Ticket..." : "Create Ticket"}
            </button>
          </div>
        </form>

        {/* ✅ Modal Component */}
        <Modal
          isOpen={modal.isOpen}
          title={modal.title}
          message={modal.message}
          type={modal.type}
          onClose={closeModal}
          onConfirm={modal.onConfirm}
          showCancel={modal.showCancel}
          confirmText={modal.confirmText}
          cancelText={modal.cancelText}
        />
      </div>
    </div>
  );
}
