import { useEffect, useState } from "react";
import { Info, UserPlus, Loader2, CheckCircle } from "lucide-react";
import api from "../../api/axios";

const ROLE_MAP = {
  Admin: "admin",
  Support: "support",
  Customer: "customer",
};

export default function CreateUserCard() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("Admin");

  // ✅ Support Engineer fields
  const [designation, setDesignation] = useState("");
  const [phone, setPhone] = useState("");

  // ✅ Customer-only fields (MATCH BACKEND EXACTLY)
  const [companyId, setCompanyId] = useState("");
  const [companies, setCompanies] = useState([]);
  const [location, setLocation] = useState("");
  const [plant, setPlant] = useState("");
  const [address, setAddress] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const isCustomer = role === "Customer";

  /* =========================
     VALIDATION HELPERS
  ========================= */
  const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const isValidPhone = (phone) => {
    const phoneDigits = phone.replace(/\D/g, "");
    return phoneDigits.length === 10;
  };

  // ✅ ALLOW ONLY LETTERS AND SPACES (NO NUMBERS, NO SPECIAL CHARS)
  // ONLY FIRST LETTER CAPS, REST LOWERCASE
  const handleNameChange = (e, setter) => {
    const value = e.target.value;
    const filteredValue = value.replace(/[^a-zA-Z\s]/g, "");
    // Convert to lowercase, then capitalize only first letter
    const formattedValue = filteredValue.toLowerCase();
    const properCaseValue =
      formattedValue.charAt(0).toUpperCase() + formattedValue.slice(1);
    setter(properCaseValue);
  };

  // ✅ ALLOW ONLY DIGITS (NO OTHER CHARACTERS)
  const handlePhoneChange = (e, setter) => {
    const value = e.target.value;
    const filteredValue = value.replace(/\D/g, "").slice(0, 10);
    setter(filteredValue);
  };

  // ✅ CONVERT EMAIL TO LOWERCASE IN REAL-TIME
  const handleEmailChange = (e) => {
    const value = e.target.value;
    setEmail(value.toLowerCase());
  };

  /* =========================
     LOAD COMPANIES
  ========================= */
  useEffect(() => {
    if (!isCustomer) return;

    api
      .get("/admin/companies")
      .then((res) => {
        setCompanies(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => setCompanies([]));
  }, [isCustomer]);

  /* =========================
     SUBMIT
  ========================= */
  const submit = async () => {
    setError("");
    setSuccess("");

    if (!name.trim()) return setError("Name is required");
    if (!email.trim()) return setError("Email is required");

    // ✅ EMAIL VALIDATION
    if (!isValidEmail(email.trim())) {
      return setError("Please enter a valid email address");
    }

    if (isCustomer) {
      if (!companyId) return setError("Company is required");
      
      // ✅ PHONE VALIDATION FOR CUSTOMER
      if (!phone.trim()) return setError("Phone number is required");
      if (!isValidPhone(phone.trim())) {
        return setError("Phone number must be exactly 10 digits");
      }
    }

    if (role === "Support") {
      if (!phone.trim()) return setError("Phone number is required for Support Engineer");
      
      // ✅ PHONE VALIDATION FOR SUPPORT ENGINEER
      if (!isValidPhone(phone.trim())) {
        return setError("Phone number must be exactly 10 digits");
      }
    }

    try {
      setLoading(true);

      await api.post("/admin/users", {
        name: name.trim(),
        email: email.trim(),
        role: ROLE_MAP[role],

        // ✅ SUPPORT ENGINEER PAYLOAD
        ...(role === "Support" && {
          designation: designation.trim() || "Support Engineer",
          phone: phone.trim(),
        }),

        // ✅ CUSTOMER PAYLOAD (PER BACKEND CONTRACT)
        ...(isCustomer && {
          company_id: companyId,
          location: location.trim(),
          plant: plant.trim(),
          phone: phone.trim(),
          address: address.trim(),
        }),
      });

      setSuccess("User created. Password setup email sent.");

      // reset
      setName("");
      setEmail("");
      setRole("Admin");
      setDesignation("");
      setPhone("");
      setCompanyId("");
      setLocation("");
      setPlant("");
      setAddress("");
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "Failed to create user. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="
        w-full bg-white border border-slate-300
        shadow-[0_10px_40px_rgba(15,23,42,0.08)]
        rounded-none px-4 py-4
        sm:rounded-2xl sm:px-6 sm:py-6 sm:mx-4
        lg:mx-auto lg:max-w-5xl lg:px-8 lg:py-8
      "
    >
      {/* HEADER */}
      <div>
        <div className="text-lg sm:text-xl font-semibold text-slate-900">
          Create New User
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Add a new team member. They will receive an email to set their password.
        </p>
      </div>

      {/* BASIC FORM */}
      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
        <input
          value={name}
          onChange={(e) => handleNameChange(e, setName)}
          placeholder="Full Name"
          className="rounded-xl border border-slate-300 px-4 py-3 text-sm"
        />

        <input
          value={email}
          onChange={handleEmailChange}
          placeholder="Email Address"
          className="rounded-xl border border-slate-300 px-4 py-3 text-sm"
        />
      </div>

      {/* ROLE */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="rounded-xl border border-slate-300 px-4 py-3 text-sm"
        >
          <option>Admin</option>
          <option>Support</option>
          <option>Customer</option>
        </select>

        <div className="flex items-start gap-3 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-700">
          <Info className="mt-0.5 h-4 w-4" />
          <p>Password setup link will be emailed to the user.</p>
        </div>
      </div>

      {/* CUSTOMER FIELDS — ONLY WHEN ROLE = CUSTOMER */}
      <div
        className={`
          overflow-hidden transition-all duration-500 ease-in-out
          ${isCustomer ? "max-h-125 opacity-100 mt-6" : "max-h-0 opacity-0"}
        `}
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {/* COMPANY */}
          <select
            value={companyId}
            onChange={(e) => setCompanyId(e.target.value)}
            className="rounded-xl border border-slate-300 px-4 py-3 text-sm"
          >
            <option value="">Select Company</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <input
            placeholder="Location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="rounded-xl border border-slate-300 px-4 py-3 text-sm"
          />

          <input
            placeholder="Plant"
            value={plant}
            onChange={(e) => setPlant(e.target.value)}
            className="rounded-xl border border-slate-300 px-4 py-3 text-sm"
          />

          <input
            placeholder="Phone"
            value={phone}
            onChange={(e) => handlePhoneChange(e, setPhone)}
            className="rounded-xl border border-slate-300 px-4 py-3 text-sm"
          />

          <textarea
            placeholder="Address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            rows={3}
            className="sm:col-span-2 rounded-xl border border-slate-300 px-4 py-3 text-sm"
          />
        </div>
      </div>

      {/* SUPPORT ENGINEER FIELDS — ONLY WHEN ROLE = SUPPORT */}
      <div
        className={`
          overflow-hidden transition-all duration-500 ease-in-out
          ${role === "Support" ? "max-h-40 opacity-100 mt-6" : "max-h-0 opacity-0"}
        `}
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {/* DESIGNATION */}
          <input
            placeholder="Designation (e.g., Senior Support Engineer)"
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
            className="rounded-xl border border-slate-300 px-4 py-3 text-sm"
          />

          {/* PHONE */}
          <input
            placeholder="Phone Number"
            value={phone}
            onChange={(e) => handlePhoneChange(e, setPhone)}
            className="rounded-xl border border-slate-300 px-4 py-3 text-sm"
          />
        </div>
      </div>

      {/* FEEDBACK */}
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      {success && (
        <div className="mt-4 flex items-center gap-2 text-sm text-green-600">
          <CheckCircle size={16} />
          {success}
        </div>
      )}

      {/* ACTION */}
      <div className="mt-8 flex justify-end">
        <button
          onClick={submit}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-white"
        >
          {loading ? <Loader2 className="animate-spin" /> : <UserPlus />}
          Create User
        </button>
      </div>
    </div>
  );
}
