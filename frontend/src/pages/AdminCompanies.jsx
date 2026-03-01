import { useEffect, useState } from "react";
import { Search, Sliders, Edit2, Trash2 } from "lucide-react";
import { getCompanies, editCompany, deleteCompany } from "../api/company.api";
import CreateCompanyCard from "./CreateCompanyCard";
import { useToast } from "../components/toast/usetoast";

// Skeleton loader for company rows
function CompanySkeleton() {
  return (
    <div className="px-6 py-4 flex justify-between items-center animate-pulse">
      <div className="flex-1">
        <div className="h-4 w-32 bg-slate-200 rounded mb-2" />
      </div>
      <div className="h-5 w-5 bg-slate-200 rounded" />
    </div>
  );
}

export default function AdminCompanies() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const { showToast } = useToast();

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editLoading, setEditLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(null);

  const loadCompanies = async () => {
    try {
      setLoading(true);
      const res = await getCompanies();
      setCompanies(res.data || []);
    } catch {
      showToast("Failed to load companies", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCompanies();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Edit company handler
  const handleEditClick = (company) => {
    setEditingId(company.id);
    setEditName(company.name);
  };

  const handleSaveEdit = async () => {
    if (!editName.trim()) {
      showToast("Company name is required", "error");
      return;
    }

    setEditLoading(true);
    try {
      await editCompany(editingId, { name: editName.trim() });
      showToast("Company updated successfully", "success");
      
      setCompanies(companies.map(c => 
        c.id === editingId ? { ...c, name: editName.trim() } : c
      ));
      setEditingId(null);
    } catch (error) {
      showToast(error.response?.data?.error || "Failed to update company", "error");
    } finally {
      setEditLoading(false);
    }
  };

  // Delete company handler
  const handleDeleteCompany = async (companyId, companyName) => {
    if (!window.confirm(`Delete company "${companyName}"?`)) return;

    setDeleteLoading(companyId);
    try {
      await deleteCompany(companyId);
      showToast("Company deleted successfully", "success");
      setCompanies(companies.filter(c => c.id !== companyId));
    } catch (error) {
      showToast(error.response?.data?.error || "Failed to delete company", "error");
    } finally {
      setDeleteLoading(null);
    }
  };

  // Filter companies based on search query
  const filteredCompanies = companies.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-4 sm:px-6 sm:py-6 md:px-8 md:py-8 pb-24 lg:pb-8">
      <div className="max-w-6xl mx-auto space-y-4 sm:space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Companies</h1>
        </div>

        {/* Create Company Card */}
        <CreateCompanyCard onCreated={loadCompanies} />

        {/* Companies List */}
        <div className="bg-white rounded-lg border border-slate-300 shadow-sm overflow-hidden">
          {/* Search and Filter */}
          <div className="p-3 sm:p-4 border-b border-slate-300">
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
                <input
                  type="text"
                  placeholder="Search companies..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <button className="inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap">
                <Sliders size={16} className="sm:w-5 sm:h-5" />
                <span className="text-xs sm:text-sm font-medium">Filter</span>
              </button>
            </div>
          </div>

          {/* Table Header - Hidden on mobile */}
          <div className="hidden sm:block px-4 sm:px-6 py-3 border-b border-slate-300 bg-slate-50">
            <div className="flex justify-between">
              <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider">Company Name</p>
              <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider">Actions</p>
            </div>
          </div>

          {/* Companies List */}
          <div className="divide-y divide-slate-300">
            {loading && (
              <>
                {Array.from({ length: 5 }).map((_, i) => (
                  <CompanySkeleton key={i} />
                ))}
              </>
            )}

            {!loading && filteredCompanies.length === 0 && (
              <p className="p-4 sm:p-6 text-center text-gray-700">
                {companies.length === 0 ? "No companies found" : "No companies match your search"}
              </p>
            )}

            {!loading && filteredCompanies.map((c) => (
              <div key={c.id} className="px-4 sm:px-6 py-3 sm:py-4 flex justify-between items-center hover:bg-slate-50 transition-colors">
                <div className="flex-1 min-w-0">
                  <p className="truncate text-gray-900">{c.name}</p>
                </div>
                <div className="flex gap-2 ml-2">
                  <button
                    onClick={() => handleEditClick(c)}
                    className="p-2 text-slate-600 hover:bg-blue-100 hover:text-blue-600 rounded transition-colors"
                    title="Edit company"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteCompany(c.id, c.name)}
                    disabled={deleteLoading === c.id}
                    className="p-2 text-slate-600 hover:bg-red-100 hover:text-red-600 rounded transition-colors disabled:opacity-50"
                    title="Delete company"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* EDIT COMPANY MODAL */}
        {editingId && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6">
              <h2 className="text-lg font-semibold mb-4">Edit Company</h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Company Name</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={editLoading}
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setEditingId(null)}
                  className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
                  disabled={editLoading}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEdit}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
                  disabled={editLoading}
                >
                  {editLoading ? "Saving..." : "Save"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
