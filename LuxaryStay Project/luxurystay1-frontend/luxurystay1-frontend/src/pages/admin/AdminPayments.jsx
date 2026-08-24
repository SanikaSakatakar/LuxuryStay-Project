import { useEffect, useMemo, useState } from "react";
import { FaSearch, FaRupeeSign } from "react-icons/fa";
import AdminLayout from "../../layouts/AdminLayout";
import { getAllPaymentsAdmin } from "../../services/paymentService";

const statusColor = {
  SUCCESS: "bg-emerald-500/20 text-emerald-400",
  FAILED: "bg-red-500/20 text-red-400",
  PENDING: "bg-amber-500/20 text-amber-400",
};

export default function AdminPayments() {
  const [payments, setPayments] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getAllPaymentsAdmin()
      .then(setPayments)
      .catch((err) => setError(err.response?.data?.message || "Couldn't load payments"))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    let list = payments;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((p) => p.hotelName.toLowerCase().includes(q) || p.userName.toLowerCase().includes(q) || p.userEmail.toLowerCase().includes(q));
    }
    if (statusFilter) list = list.filter((p) => p.paymentStatus === statusFilter);
    return list;
  }, [payments, search, statusFilter]);

  const totals = {
    revenue: payments.filter((p) => p.paymentStatus === "SUCCESS").reduce((s, p) => s + (p.amount || 0), 0),
    successful: payments.filter((p) => p.paymentStatus === "SUCCESS").length,
    failed: payments.filter((p) => p.paymentStatus === "FAILED").length,
  };

  return (
    <AdminLayout>
      <h1 className="text-3xl font-bold text-white mb-8">Payments</h1>

      <div className="grid grid-cols-3 gap-5 mb-8 max-w-xl">
        <div className="rounded-2xl bg-white/5 border border-white/10 p-5">
          <FaRupeeSign className="text-amber-400 mb-2" />
          <p className="text-xl font-bold text-white">₹{totals.revenue.toLocaleString("en-IN")}</p>
          <p className="text-gray-400 text-xs mt-1">Total Revenue</p>
        </div>
        <div className="rounded-2xl bg-white/5 border border-white/10 p-5">
          <p className="text-xl font-bold text-emerald-400">{totals.successful}</p>
          <p className="text-gray-400 text-xs mt-1">Successful</p>
        </div>
        <div className="rounded-2xl bg-white/5 border border-white/10 p-5">
          <p className="text-xl font-bold text-red-400">{totals.failed}</p>
          <p className="text-gray-400 text-xs mt-1">Failed</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative max-w-sm flex-1">
          <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search hotel or guest..."
            className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white outline-none focus:border-amber-400">
          <option value="">All Statuses</option>
          <option value="SUCCESS">Success</option>
          <option value="FAILED">Failed</option>
          <option value="PENDING">Pending</option>
        </select>
      </div>

      <div className="rounded-2xl bg-white/5 border border-white/10 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-gray-400 border-b border-white/10">
            <tr>
              <th className="p-4">Hotel</th><th className="p-4">Guest</th><th className="p-4">Amount</th>
              <th className="p-4">Method</th><th className="p-4">Status</th><th className="p-4">Refund</th><th className="p-4">Date</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="p-6 text-center text-gray-400">Loading...</td></tr>
            ) : error ? (
              <tr><td colSpan={7} className="p-6 text-center text-red-400">{error}</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={7} className="p-6 text-center text-gray-400">No payments found.</td></tr>
            ) : filtered.map((p) => (
              <tr key={p.id} className="border-b border-white/5 text-gray-200">
                <td className="p-4 font-medium">{p.hotelName}</td>
                <td className="p-4">
                  <div>{p.userName}</div>
                  <div className="text-xs text-gray-500">{p.userEmail}</div>
                </td>
                <td className="p-4 text-amber-400 font-semibold">₹{(p.amount || 0).toLocaleString("en-IN")}</td>
                <td className="p-4 capitalize">{p.paymentMethod || "—"}</td>
                <td className="p-4">
                  <span className={`text-xs px-2 py-1 rounded-full ${statusColor[p.paymentStatus] || "bg-white/10 text-gray-300"}`}>{p.paymentStatus}</span>
                </td>
                <td className="p-4 text-gray-400">{p.refundStatus !== "NONE" ? p.refundStatus : "—"}</td>
                <td className="p-4 text-gray-400">{p.paymentDate ? new Date(p.paymentDate).toLocaleDateString() : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}
