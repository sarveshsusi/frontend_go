import { useEffect, useState, useMemo, useRef } from "react";
import { Search, MoreHorizontal, Filter, Edit2, Trash2 } from "lucide-react";
import { getUsers, editUser, deleteUser } from "../../api/user.api";
import { useToast } from "../toast/usetoast";
import Modal from "../Modal/Modal";

/* =========================
   STATUS COLORS
========================= */
const STATUS_STYLE = {
  active: "bg-green-100 text-green-700",
  pending: "bg-yellow-100 text-yellow-700",
  inactive: "bg-slate-200 text-slate-700",
};

/* =========================
   HELPERS
========================= */
const formatDate = (date) => {
  if (!date) return "—";

  const iso = date
    .replace(" ", "T")
    .replace(/\.\d+/, "")
    .replace("+00", "Z");

  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";

  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
};

const getInitials = (name = "") => {
  const p = name.trim().split(" ");
  return p.length > 1
    ? p[0][0].toUpperCase() + p[1][0].toUpperCase()
    : p[0]?.[0]?.toUpperCase();
};

/* =========================
   SKELETON
========================= */
const SkeletonRow = () => (
  <tr className="animate-pulse">
    <td className="px-6 py-4">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-slate-200" />
        <div className="space-y-2">
          <div className="h-3 w-32 bg-slate-200 rounded" />
          <div className="h-3 w-48 bg-slate-200 rounded" />
        </div>
      </div>
    </td>
    <td className="px-6 py-4"><div className="h-3 w-16 bg-slate-200 rounded" /></td>
    <td className="px-6 py-4"><div className="h-5 w-20 bg-slate-200 rounded-full" /></td>
    <td className="px-6 py-4"><div className="h-3 w-24 bg-slate-200 rounded" /></td>
    <td className="px-6 py-4 text-right"><div className="h-4 w-4 bg-slate-200 rounded" /></td>
  </tr>
);

export default function UsersTable() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [filterOpen, setFilterOpen] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ 
    name: "", 
    email: "",
    role: "",
    is_active: true 
  });
  const [editLoading, setEditLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(null);

  const filterRef = useRef(null);
  const pageSize = 3;
  const { showToast } = useToast();

  // ✅ Modal State
  const [modal, setModal] = useState({
    isOpen: false,
    title: "",
    message: "",
    type: "info",
    userId: null,
    userName: null,
    onConfirm: null,
  });

  const showModal = (title, message, type = "info", userId = null, userName = null) => {
    setModal({
      isOpen: true,
      title,
      message,
      type,
      userId,
      userName,
    });
  };

  const closeModal = () => {
    setModal({ ...modal, isOpen: false });
  };

  /* =========================
     FETCH USERS
  ========================= */
  useEffect(() => {
    let alive = true;

    const fetchUsers = async () => {
      setLoading(true);
      try {
        const res = await getUsers(page);
        if (!alive) return;

        const mapped = (res.data.users || []).map((u) => ({
          ...u,
          role: u.role?.toLowerCase(),
          created_at: u.created_at || u.createdAt || null,
        }));

        setUsers(mapped);
        setTotal(res.data.total || 0);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
    return () => (alive = false);
  }, [page]);

  /* =========================
     EDIT USER
  ========================= */
  const handleEditClick = (user) => {
    setEditingId(user.id);
    setEditForm({ 
      name: user.name,
      email: user.email,
      role: user.role,
      is_active: user.is_active !== false
    });
  };

  const handleSaveEdit = async () => {
    if (!editForm.name.trim()) {
      showToast("Name is required", "error");
      return;
    }

    setEditLoading(true);
    try {
      await editUser(editingId, { 
        name: editForm.name,
        email: editForm.email,
        role: editForm.role,
        is_active: editForm.is_active
      });
      showToast("User updated successfully", "success");
      
      setUsers(users.map(u => 
        u.id === editingId 
          ? { ...u, name: editForm.name, is_active: editForm.is_active } 
          : u
      ));
      setEditingId(null);
    } catch (error) {
      showToast(error.response?.data?.error || "Failed to update user", "error");
    } finally {
      setEditLoading(false);
    }
  };

  /* =========================
     DELETE USER
  ========================= */
  const handleDeleteUser = async (userId, userName) => {
    showModal(
      "Delete User",
      `Delete user "${userName}"? This cannot be undone.`,
      "error",
      userId,
      userName
    );
  };

  const confirmDelete = async () => {
    if (!modal.userId) return;

    setDeleteLoading(modal.userId);
    try {
      await deleteUser(modal.userId);
      showToast("User deleted successfully", "success");
      setUsers(users.filter(u => u.id !== modal.userId));
      closeModal();
    } catch (error) {
      showToast(error.response?.data?.error || "Failed to delete user", "error");
    } finally {
      setDeleteLoading(null);
    }
  };

  /* =========================
     CLOSE FILTER ON OUTSIDE CLICK
  ========================= */
  useEffect(() => {
    const close = (e) => {
      if (filterRef.current && !filterRef.current.contains(e.target)) {
        setFilterOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  /* =========================
     FILTER
  ========================= */
  const filteredUsers = useMemo(() => {
    const q = search.toLowerCase();
    return users.filter(
      (u) =>
        (u.name?.toLowerCase().includes(q) ||
          u.email?.toLowerCase().includes(q)) &&
        (roleFilter === "all" || u.role === roleFilter)
    );
  }, [users, search, roleFilter]);

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="mt-8 rounded-2xl bg-white border border-slate-300 shadow overflow-hidden">

      {/* SEARCH + FILTER */}
      <div className="flex items-center justify-between gap-3 p-4 border-b border-none bg-white">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl bg-slate-50 px-4 py-3 pl-9 text-sm"
            placeholder="Search users..."
          />
        </div>

        <div className="relative" ref={filterRef}>
          <button
            onClick={() => setFilterOpen(!filterOpen)}
            className="flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm"
          >
            <Filter className="h-4 w-4 border-none text-slate-500"  />
            {roleFilter === "all" ? "Filter" : roleFilter}
          </button>

          {filterOpen && (
            <div className="absolute right-0 mt-2 w-44 rounded-xl border border-slate-300 bg-white shadow-lg z-50">
              {["all", "support", "customer"].map((r) => (
                <button
                  key={r}
                  onClick={() => {
                    setRoleFilter(r);
                    setPage(1);
                    setFilterOpen(false);
                  }}
                  className="block w-full px-4 py-2 text-left capitalize border-none hover:bg-slate-50"
                >
                  {r === "all" ? "All Roles" : r}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* DESKTOP TABLE */}
  
      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full text-sm border border-slate-200">
          <thead className="bg-slate-50 border border-slate-200 ">
            <tr>
              <th className="px-6 py-4 text-left">User</th>
              <th className="px-6 py-4 text-left">Role</th>
              <th className="px-6 py-4 text-left">Status</th>
              <th className="px-6 py-4 text-left">Created At</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading
              ? Array.from({ length: 3 }).map((_, i) => <SkeletonRow key={i} />)
              : filteredUsers.length === 0
              ? (
                <tr>
                  <td colSpan="5" className="h-24 px-6 py-4 text-center">
                    <div className="flex flex-col items-center justify-center h-full">
                      <p className="text-slate-500 text-sm font-medium">No users found</p>
                      <p className="text-slate-400 text-xs mt-1">Try adjusting your search or filters</p>
                    </div>
                  </td>
                </tr>
              )
              : filteredUsers.map((u) => (
                  <tr key={u.id} className="border border-slate-200 hover:bg-slate-50">
                    <td className="px-6 py-4 flex gap-3 items-center">
                      <div className="h-10 w-10 rounded-full bg-blue-600 text-white flex items-center justify-center">
                        {getInitials(u.name)}
                      </div>
                      <div>
                        <p className="font-medium">{u.name}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 capitalize">{u.role}</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        u.is_active 
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-red-100 text-red-700'
                      }`}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4">{formatDate(u.created_at)}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => handleEditClick(u)}
                          className="p-2 text-slate-600 hover:bg-blue-100 hover:text-blue-600 rounded-lg transition-colors"
                          title="Edit user"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteUser(u.id, u.name)}
                          disabled={deleteLoading === u.id}
                          className="p-2 text-slate-600 hover:bg-red-100 hover:text-red-600 rounded-lg transition-colors disabled:opacity-50"
                          title="Delete user"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>

      {/* MOBILE CARDS */}
      <div className="lg:hidden divide-y border-t border-slate-200">
        {loading
          ? Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="p-4 animate-pulse h-20 bg-slate-100" />
            ))
          : filteredUsers.length === 0
          ? (
            <div className="h-24 flex flex-col items-center justify-center p-4">
              <p className="text-slate-500 text-sm font-medium">No users found</p>
              <p className="text-slate-400 text-xs mt-1">Try adjusting your search or filters</p>
            </div>
          )
          : filteredUsers.map((u) => (
              <div key={u.id} className="p-4 border-slate-300 flex justify-between items-start">
                <div className="flex-1">
                  <p className="font-medium">{u.name}</p>
                  <p className="text-xs">{u.email}</p>
                  <p className="text-xs">{u.role}</p>
                  <p className="text-xs mt-1">{formatDate(u.created_at)}</p>
                  <span className={`inline-block mt-2 px-2 py-1 rounded text-xs font-medium ${
                    u.is_active 
                      ? 'bg-green-100 text-green-700' 
                      : 'bg-red-100 text-red-700'
                  }`}>
                    {u.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div className="flex gap-2 ml-2">
                  <button
                    onClick={() => handleEditClick(u)}
                    className="p-2 text-slate-600 hover:bg-blue-100 hover:text-blue-600 rounded transition-colors"
                    title="Edit user"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteUser(u.id, u.name)}
                    disabled={deleteLoading === u.id}
                    className="p-2 text-slate-600 hover:bg-red-100 hover:text-red-600 rounded transition-colors disabled:opacity-50"
                    title="Delete user"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
      </div>

      {/* PAGINATION */}
      <div className="flex justify-between p-4 text-sm border border-slate-200">
        <span>
          Showing {(page - 1) * pageSize + 1}–
          {Math.min(page * pageSize, total)} of {total}
        </span>
        <div className="flex gap-2">
          {Array.from({ length: totalPages }).map((_, i) => (
            <button
              key={i}
              onClick={() => setPage(i + 1)}
              className={`h-8 w-8 rounded border ${
                page === i + 1 ? "bg-blue-600 text-white" : ""
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </div>

      {/* ✅ DELETE CONFIRMATION MODAL */}
      <Modal
        isOpen={modal.isOpen}
        title={modal.title}
        message={modal.message}
        type={modal.type}
        onClose={closeModal}
        onConfirm={confirmDelete}
        confirmText="Delete"
        showCancel={true}
        cancelText="Cancel"
      />

      {/* EDIT USER MODAL */}
      {editingId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6">
            <h2 className="text-lg font-semibold mb-4">Edit User</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  disabled={editLoading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={editForm.email}
                  disabled
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-slate-50 text-slate-500 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
                <input
                  type="text"
                  value={editForm.role}
                  disabled
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-slate-50 text-slate-500 cursor-not-allowed capitalize"
                />
              </div>

              {/* IS ACTIVE TOGGLE */}
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200">
                <label className="text-sm font-medium text-slate-700">
                  Status
                </label>
                <button
                  onClick={() => setEditForm({ ...editForm, is_active: !editForm.is_active })}
                  disabled={editLoading}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    editForm.is_active
                      ? 'bg-green-100 text-green-700 hover:bg-green-200'
                      : 'bg-red-100 text-red-700 hover:bg-red-200'
                  } disabled:opacity-50`}
                >
                  {editForm.is_active ? 'Active' : 'Inactive'}
                </button>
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
  );
}
