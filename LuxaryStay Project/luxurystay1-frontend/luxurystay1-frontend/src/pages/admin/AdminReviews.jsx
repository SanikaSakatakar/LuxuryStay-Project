import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { FaTrash, FaSearch, FaFlag, FaCheckCircle } from "react-icons/fa";
import AdminLayout from "../../layouts/AdminLayout";
import StarRating from "../../components/StarRating";
import { getAllReviewsAdmin, deleteReviewAdmin } from "../../services/reviewService";

export default function AdminReviews() {
  const [reviews, setReviews] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState(""); // "", "reported", "verified"
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setReviews(await getAllReviewsAdmin());
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't load reviews");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const handleDelete = async (id) => {
    if (!confirm("Remove this review permanently?")) return;
    try {
      await deleteReviewAdmin(id);
      toast.success("Review removed");
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't remove review");
    }
  };

  const filtered = useMemo(() => {
    let list = reviews;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (r) => r.hotelName.toLowerCase().includes(q) || r.userName.toLowerCase().includes(q) || (r.comment || "").toLowerCase().includes(q)
      );
    }
    if (filter === "reported") list = list.filter((r) => r.reported);
    if (filter === "verified") list = list.filter((r) => r.verifiedStay);
    return list;
  }, [reviews, search, filter]);

  const stats = {
    total: reviews.length,
    reported: reviews.filter((r) => r.reported).length,
    avgRating: reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : "—",
  };

  return (
    <AdminLayout>
      <h1 className="text-3xl font-bold text-white mb-8">Manage Reviews</h1>

      <div className="grid grid-cols-3 gap-5 mb-8 max-w-xl">
        <div className="rounded-2xl bg-white/5 border border-white/10 p-5">
          <p className="text-2xl font-bold text-white">{stats.total}</p>
          <p className="text-gray-400 text-xs mt-1">Total Reviews</p>
        </div>
        <div className="rounded-2xl bg-white/5 border border-white/10 p-5">
          <p className="text-2xl font-bold text-red-400">{stats.reported}</p>
          <p className="text-gray-400 text-xs mt-1">Reported</p>
        </div>
        <div className="rounded-2xl bg-white/5 border border-white/10 p-5">
          <p className="text-2xl font-bold text-amber-400">{stats.avgRating}</p>
          <p className="text-gray-400 text-xs mt-1">Avg Rating</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative max-w-sm flex-1">
          <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search hotel, guest, or comment..."
            className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400" />
        </div>
        <select value={filter} onChange={(e) => setFilter(e.target.value)}
          className="px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white outline-none focus:border-amber-400">
          <option value="">All Reviews</option>
          <option value="reported">Reported Only</option>
          <option value="verified">Verified Stays Only</option>
        </select>
      </div>

      <div className="rounded-2xl bg-white/5 border border-white/10 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-gray-400 border-b border-white/10">
            <tr>
              <th className="p-4">Hotel</th><th className="p-4">Guest</th><th className="p-4">Rating</th>
              <th className="p-4">Comment</th><th className="p-4">Flags</th><th className="p-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="p-6 text-center text-gray-400">Loading...</td></tr>
            ) : error ? (
              <tr><td colSpan={6} className="p-6 text-center text-red-400">{error}</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-gray-400">No reviews found.</td></tr>
            ) : filtered.map((r) => (
              <tr key={r.id} className="border-b border-white/5 text-gray-200 align-top">
                <td className="p-4 font-medium">{r.hotelName}</td>
                <td className="p-4">{r.userName}</td>
                <td className="p-4"><StarRating rating={r.rating} /></td>
                <td className="p-4 max-w-xs truncate" title={r.comment}>{r.comment || "—"}</td>
                <td className="p-4 flex flex-col gap-1">
                  {r.reported && <span className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-red-500/20 text-red-400 w-fit"><FaFlag size={10} /> Reported</span>}
                  {r.verifiedStay && <span className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-emerald-500/20 text-emerald-400 w-fit"><FaCheckCircle size={10} /> Verified</span>}
                </td>
                <td className="p-4">
                  <button onClick={() => handleDelete(r.id)} className="text-red-400 hover:text-red-300"><FaTrash /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}
