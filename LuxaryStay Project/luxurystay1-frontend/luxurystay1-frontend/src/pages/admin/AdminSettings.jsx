import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FaLock, FaServer, FaCheckCircle, FaTimesCircle } from "react-icons/fa";
import AdminLayout from "../../layouts/AdminLayout";
import { changePassword } from "../../services/userService";
import { getRazorpayStatus } from "../../services/paymentService";
import { useAuth } from "../../context/AuthContext";

export default function AdminSettings() {
  const { user } = useAuth();
  const [pwForm, setPwForm] = useState({ current: "", next: "", confirm: "" });
  const [saving, setSaving] = useState(false);
  const [razorpayConfigured, setRazorpayConfigured] = useState(null);

  useEffect(() => {
    getRazorpayStatus().then(setRazorpayConfigured);
  }, []);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.next !== pwForm.confirm) {
      toast.error("New passwords don't match");
      return;
    }
    if (pwForm.next.length < 6) {
      toast.error("New password must be at least 6 characters");
      return;
    }
    setSaving(true);
    try {
      await changePassword({ current: pwForm.current, next: pwForm.next });
      toast.success("Password updated");
      setPwForm({ current: "", next: "", confirm: "" });
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't update password");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <h1 className="text-3xl font-bold text-white mb-8">Settings</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-4xl">
        <form onSubmit={handlePasswordChange} className="rounded-2xl bg-white/5 border border-white/10 p-6 h-fit">
          <h3 className="text-white font-semibold mb-1 flex items-center gap-2"><FaLock className="text-amber-400" /> Account Security</h3>
          <p className="text-gray-400 text-sm mb-4">Signed in as {user?.email}</p>
          <input required type="password" placeholder="Current password" value={pwForm.current}
            onChange={(e) => setPwForm({ ...pwForm, current: e.target.value })}
            className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400 mb-3" />
          <input required type="password" placeholder="New password" value={pwForm.next}
            onChange={(e) => setPwForm({ ...pwForm, next: e.target.value })}
            className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400 mb-3" />
          <input required type="password" placeholder="Confirm new password" value={pwForm.confirm}
            onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })}
            className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400 mb-4" />
          <button type="submit" disabled={saving} className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-bold hover:scale-105 transition disabled:opacity-50">
            {saving ? "Saving..." : "Update Password"}
          </button>
        </form>

        <div className="rounded-2xl bg-white/5 border border-white/10 p-6 h-fit">
          <h3 className="text-white font-semibold mb-4 flex items-center gap-2"><FaServer className="text-amber-400" /> System Status</h3>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between text-gray-300">
              <span>Razorpay Payments</span>
              {razorpayConfigured === null ? (
                <span className="text-gray-500">Checking...</span>
              ) : razorpayConfigured ? (
                <span className="flex items-center gap-1 text-emerald-400"><FaCheckCircle /> Configured</span>
              ) : (
                <span className="flex items-center gap-1 text-amber-400"><FaTimesCircle /> Test mode (no live keys set)</span>
              )}
            </div>
            <div className="flex items-center justify-between text-gray-300">
              <span>Local Image Uploads</span>
              <span className="flex items-center gap-1 text-emerald-400"><FaCheckCircle /> Active (/uploads)</span>
            </div>
            <div className="flex items-center justify-between text-gray-300">
              <span>Bundled Demo Hotel Images</span>
              <span className="flex items-center gap-1 text-emerald-400"><FaCheckCircle /> Active (/hotel-images)</span>
            </div>
          </div>
          <p className="text-gray-500 text-xs mt-4">
            Razorpay test mode simulates payments without a real charge — cards ending in 0000 simulate a decline. Set live keys via environment variables to accept real payments.
          </p>
        </div>
      </div>
    </AdminLayout>
  );
}
