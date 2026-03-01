import { useEffect, useState } from "react";
import { Edit2, Trash2 } from "lucide-react";
import api from "../api/axios";
import { editSolution, deleteSolution } from "../api/solution.api";
import { useToast } from "../components/toast/usetoast";

export default function AdminSolutions() {
  const [solutions, setSolutions] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const { showToast } = useToast();

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ title: "", description: "" });
  const [editLoading, setEditLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(null);

  /* =========================
     LOAD SOLUTIONS
  ========================= */
  useEffect(() => {
    api.get("/admin/solutions").then((res) => {
      setSolutions(res.data || []);
    }).catch(() => {
      showToast("Failed to load solutions", "error");
    });
  }, [showToast]);

  /* =========================
     CREATE SOLUTION
  ========================= */
  const submit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast("Title required", "error");
      return;
    }

    setLoading(true);
    try {
      const res = await api.post("/admin/solutions", {
        title: title.trim(),
        description: description.trim(),
      });

      setSolutions((prev) => [res.data, ...prev]);
      showToast("Solution created successfully", "success");
      setTitle("");
      setDescription("");
    } catch {
      showToast("Failed to create solution", "error");
    } finally {
      setLoading(false);
    }
  };

  /* =========================
     EDIT SOLUTION
  ========================= */
  const handleEditClick = (solution) => {
    setEditingId(solution.id);
    setEditForm({ title: solution.title, description: solution.description });
  };

  const handleSaveEdit = async () => {
    if (!editForm.title.trim()) {
      showToast("Title is required", "error");
      return;
    }

    setEditLoading(true);
    try {
      await editSolution(editingId, editForm);
      showToast("Solution updated successfully", "success");
      
      setSolutions(solutions.map(s => 
        s.id === editingId ? { ...s, ...editForm } : s
      ));
      setEditingId(null);
    } catch (error) {
      showToast(error.response?.data?.error || "Failed to update solution", "error");
    } finally {
      setEditLoading(false);
    }
  };

  /* =========================
     DELETE SOLUTION
  ========================= */
  const handleDeleteSolution = async (solutionId, solutionTitle) => {
    if (!window.confirm(`Delete solution "${solutionTitle}"?`)) return;

    setDeleteLoading(solutionId);
    try {
      await deleteSolution(solutionId);
      showToast("Solution deleted successfully", "success");
      setSolutions(solutions.filter(s => s.id !== solutionId));
    } catch (error) {
      showToast(error.response?.data?.error || "Failed to delete solution", "error");
    } finally {
      setDeleteLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-4 sm:px-6 sm:py-6 md:px-8 md:py-8 pb-24 lg:pb-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-xl sm:text-2xl md:text-3xl font-semibold mb-6 sm:mb-8">Solutions</h1>

        {/* CREATE */}
        <form onSubmit={submit} className="bg-white p-6 sm:p-8 rounded-lg border border-slate-300 shadow-sm mb-8">
          <h2 className="text-lg sm:text-xl font-semibold mb-4 sm:mb-5">Create New Solution</h2>
          
          <div className="space-y-4 sm:space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Solution Title</label>
              <input
                placeholder="e.g. CCTV Camera"
                className="w-full border border-slate-300 rounded-lg px-4 py-2.5 sm:py-3 text-sm sm:text-base placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-slate-50"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={loading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Description (Optional)</label>
              <textarea
                placeholder="Describe the solution..."
                className="w-full border border-slate-300 rounded-lg px-4 py-2.5 sm:py-3 text-sm sm:text-base placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-slate-50 resize-none min-h-24 sm:min-h-28"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={loading}
              />
            </div>

            <button
              disabled={loading}
              className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 sm:py-3 rounded-lg text-sm sm:text-base font-semibold disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? "Creating..." : "Create Solution"}
            </button>
          </div>
        </form>

        {/* LIST */}
        <div className="bg-white rounded-lg border border-slate-300 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm sm:text-base">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 sm:px-6 py-3 sm:py-4 text-left font-semibold text-gray-900">Title</th>
                  <th className="px-4 sm:px-6 py-3 sm:py-4 text-left font-semibold text-gray-900 hidden sm:table-cell">Description</th>
                  <th className="px-4 sm:px-6 py-3 sm:py-4 text-right font-semibold text-gray-900">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {solutions.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 sm:px-6 py-3 sm:py-4 text-gray-900 font-medium">{s.title}</td>
                    <td className="px-4 sm:px-6 py-3 sm:py-4 text-gray-600 hidden sm:table-cell">
                      {s.description || "-"}
                    </td>
                    <td className="px-4 sm:px-6 py-3 sm:py-4 text-right">
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => handleEditClick(s)}
                          className="p-2 text-slate-600 hover:bg-blue-100 hover:text-blue-600 rounded transition-colors"
                          title="Edit solution"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteSolution(s.id, s.title)}
                          disabled={deleteLoading === s.id}
                          className="p-2 text-slate-600 hover:bg-red-100 hover:text-red-600 rounded transition-colors disabled:opacity-50"
                          title="Delete solution"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {solutions.length === 0 && (
              <div className="px-4 sm:px-6 py-8 text-center text-sm sm:text-base text-gray-500">
                No solutions created yet.
              </div>
            )}
          </div>
        </div>

        {/* EDIT SOLUTION MODAL */}
        {editingId && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6">
              <h2 className="text-lg font-semibold mb-4">Edit Solution</h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Solution Title</label>
                  <input
                    type="text"
                    value={editForm.title}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={editLoading}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Description (Optional)</label>
                  <textarea
                    value={editForm.description}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none min-h-24"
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
