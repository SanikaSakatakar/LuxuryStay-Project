import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FaTrash, FaSearch, FaBan, FaUnlockAlt, FaCrown } from "react-icons/fa";
import AdminLayout from "../../layouts/AdminLayout";
import { getAllUsers, deleteUser, blockUser, unblockUser, changeUserRole } from "../../services/userService";

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setUsers(await getAllUsers());
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't load users");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const handleDelete = async (id) => {
    if (!confirm("Remove this user?")) return;
    try {
      await deleteUser(id);
      toast.success("User removed");
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't remove user");
    }
  };

  const handleToggleBlock = async (u) => {
    try {
      if (u.blocked) {
        await unblockUser(u.id);
        toast.success(`${u.fullName} unblocked`);
      } else {
        await blockUser(u.id);
        toast.success(`${u.fullName} blocked`);
      }
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't update user");
    }
  };

  const handleToggleOwner = async (u) => {
    const newRole = u.role === "OWNER" ? "USER" : "OWNER";
    try {
      await changeUserRole(u.id, newRole);
      toast.success(`${u.fullName} is now ${newRole === "OWNER" ? "a hotel Owner" : "a regular User"}`);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't change role");
    }
  };

  const filtered = users.filter(
    (u) => u.fullName.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminLayout>
      <h1 className="text-3xl font-bold text-white mb-8">Manage Users</h1>

      <div className="relative mb-6 max-w-sm">
        <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search users..."
          className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400" />
      </div>

      <div className="rounded-2xl bg-white/5 border border-white/10 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-gray-400 border-b border-white/10">
            <tr><th className="p-4">Name</th><th className="p-4">Email</th><th className="p-4">Phone</th><th className="p-4">Role</th><th className="p-4">Status</th><th className="p-4">Actions</th></tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="p-6 text-center text-gray-400">Loading...</td></tr>
            ) : error ? (
              <tr><td colSpan={6} className="p-6 text-center text-red-400">{error}</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-gray-400">No users found.</td></tr>
            ) : filtered.map((u) => (
              <tr key={u.id} className="border-b border-white/5 text-gray-200">
                <td className="p-4">{u.fullName}</td>
                <td className="p-4">{u.email}</td>
                <td className="p-4">{u.phone || "—"}</td>
                <td className="p-4">
                  <span className={`text-xs px-2 py-1 rounded-full ${u.role === "ADMIN" ? "bg-amber-400/20 text-amber-400" : u.role === "OWNER" ? "bg-purple-400/20 text-purple-300" : "bg-white/10 text-gray-300"}`}>{u.role}</span>
                </td>
                <td className="p-4">
                  <span className={`text-xs px-2 py-1 rounded-full ${u.blocked ? "bg-red-500/20 text-red-400" : "bg-emerald-500/20 text-emerald-400"}`}>
                    {u.blocked ? "Blocked" : "Active"}
                  </span>
                </td>
                <td className="p-4 flex gap-3">
                  {u.role !== "ADMIN" && (
                    <>
                      <button onClick={() => handleToggleOwner(u)} title="Toggle Owner role" className="text-purple-400 hover:text-purple-300"><FaCrown /></button>
                      <button onClick={() => handleToggleBlock(u)} title={u.blocked ? "Unblock" : "Block"} className={u.blocked ? "text-emerald-400 hover:text-emerald-300" : "text-amber-400 hover:text-amber-300"}>
                        {u.blocked ? <FaUnlockAlt /> : <FaBan />}
                      </button>
                      <button onClick={() => handleDelete(u.id)} className="text-red-400 hover:text-red-300"><FaTrash /></button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}
