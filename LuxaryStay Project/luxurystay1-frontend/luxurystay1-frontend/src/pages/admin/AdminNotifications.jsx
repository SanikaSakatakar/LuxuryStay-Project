import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FaBullhorn, FaBell } from "react-icons/fa";
import AdminLayout from "../../layouts/AdminLayout";
import { getAllNotificationsAdmin, broadcastNotification } from "../../services/notificationService";

const typeColor = {
  BOOKING: "bg-blue-500/20 text-blue-400",
  PAYMENT: "bg-emerald-500/20 text-emerald-400",
  COUPON: "bg-amber-500/20 text-amber-400",
  CANCELLATION: "bg-red-500/20 text-red-400",
  HOTEL: "bg-purple-500/20 text-purple-300",
  SYSTEM: "bg-white/10 text-gray-300",
};

export default function AdminNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({ title: "", message: "", type: "SYSTEM" });
  const [sending, setSending] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setNotifications(await getAllNotificationsAdmin());
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't load notifications");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const handleBroadcast = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.message.trim()) {
      toast.error("Title and message are required");
      return;
    }
    setSending(true);
    try {
      await broadcastNotification(form);
      toast.success("Notification sent to every registered user");
      setForm({ title: "", message: "", type: "SYSTEM" });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't send notification");
    } finally {
      setSending(false);
    }
  };

  return (
    <AdminLayout>
      <h1 className="text-3xl font-bold text-white mb-8">Notifications</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <form onSubmit={handleBroadcast} className="lg:col-span-1 rounded-2xl bg-white/5 border border-white/10 p-6 h-fit">
          <h3 className="text-white font-semibold mb-4 flex items-center gap-2"><FaBullhorn className="text-amber-400" /> Broadcast to All Users</h3>
          <input required placeholder="Title" value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400 mb-3" />
          <textarea required placeholder="Message" rows={4} value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400 mb-3 resize-none" />
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}
            className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white outline-none focus:border-amber-400 mb-4">
            <option value="SYSTEM">System</option>
            <option value="HOTEL">Hotel</option>
            <option value="COUPON">Coupon / Promo</option>
          </select>
          <button type="submit" disabled={sending} className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-bold hover:scale-105 transition disabled:opacity-50">
            {sending ? "Sending..." : "Send to Everyone"}
          </button>
        </form>

        <div className="lg:col-span-2 rounded-2xl bg-white/5 border border-white/10 p-6">
          <h3 className="text-white font-semibold mb-4 flex items-center gap-2"><FaBell className="text-amber-400" /> All Sent Notifications</h3>
          {loading ? (
            <p className="text-gray-400 text-sm">Loading...</p>
          ) : error ? (
            <p className="text-red-400 text-sm">{error}</p>
          ) : notifications.length === 0 ? (
            <p className="text-gray-400 text-sm">No notifications sent yet.</p>
          ) : (
            <div className="space-y-3 max-h-[520px] overflow-y-auto pr-2">
              {notifications.map((n) => (
                <div key={n.id} className="rounded-xl bg-white/5 border border-white/10 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-white font-medium">{n.title}</span>
                    <span className={`text-xs px-2 py-1 rounded-full shrink-0 ${typeColor[n.type] || typeColor.SYSTEM}`}>{n.type}</span>
                  </div>
                  <p className="text-gray-400 text-sm mt-1">{n.message}</p>
                  <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
                    <span>To: {n.user?.fullName || n.user?.email || "Unknown user"}</span>
                    <span>{n.createdAt ? new Date(n.createdAt).toLocaleString() : ""}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
