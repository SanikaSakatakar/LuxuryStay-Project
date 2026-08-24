import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FaUser, FaEnvelope, FaPhone, FaMapMarkerAlt, FaLock } from "react-icons/fa";
import Layout from "../layouts/Layout";
import { useAuth } from "../context/AuthContext";
import { updateProfile, getProfile, changePassword } from "../services/userService";

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", address: "" });
  const [pwForm, setPwForm] = useState({ current: "", next: "", confirm: "" });
  const [saving, setSaving] = useState(false);
  const [changingPw, setChangingPw] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const stored = await getProfile();
        setForm({
          fullName: stored.fullName || "",
          email: stored.email || "",
          phone: stored.phone || "",
          address: stored.address || "",
        });
      } catch {
        // fall back to whatever AuthContext already has
        setForm({
          fullName: user?.fullName || "",
          email: user?.email || "",
          phone: user?.phone || "",
          address: user?.address || "",
        });
      }
    })();
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ fullName: form.fullName, phone: form.phone, address: form.address });
      await refreshUser();
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't update profile");
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.next.length < 6) return toast.error("New password must be at least 6 characters");
    if (pwForm.next !== pwForm.confirm) return toast.error("Passwords do not match");

    setChangingPw(true);
    try {
      await changePassword(pwForm);
      setPwForm({ current: "", next: "", confirm: "" });
      toast.success("Password changed successfully");
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't change password");
    } finally {
      setChangingPw(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-2 gap-8">
        <form onSubmit={handleSave} className="rounded-3xl bg-white/5 border border-white/10 p-8">
          <h2 className="text-2xl font-bold text-white mb-6">Edit Profile</h2>

          <div className="relative mb-5">
            <FaUser className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-400" />
            <input
              type="text" placeholder="Full Name" value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400"
            />
          </div>

          <div className="relative mb-5">
            <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-400" />
            <input
              type="email" value={form.email} disabled
              className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-gray-400 cursor-not-allowed"
            />
          </div>

          <div className="relative mb-5">
            <FaPhone className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-400" />
            <input
              type="tel" placeholder="Phone Number" value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400"
            />
          </div>

          <div className="relative mb-5">
            <FaMapMarkerAlt className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-400" />
            <input
              type="text" placeholder="Address" value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400"
            />
          </div>

          <button type="submit" disabled={saving}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-bold hover:scale-105 transition disabled:opacity-50">
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>

        <form onSubmit={handlePasswordChange} className="rounded-3xl bg-white/5 border border-white/10 p-8 h-fit">
          <h2 className="text-2xl font-bold text-white mb-6">Change Password</h2>

          {[
            { key: "current", label: "Current Password" },
            { key: "next", label: "New Password" },
            { key: "confirm", label: "Confirm New Password" },
          ].map((f) => (
            <div key={f.key} className="relative mb-5">
              <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-400" />
              <input
                type="password"
                placeholder={f.label}
                value={pwForm[f.key]}
                onChange={(e) => setPwForm({ ...pwForm, [f.key]: e.target.value })}
                required
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400"
              />
            </div>
          ))}

          <button type="submit" disabled={changingPw}
            className="w-full py-3 rounded-xl bg-white/10 text-white font-bold hover:bg-white/20 transition disabled:opacity-50">
            {changingPw ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>
    </Layout>
  );
}
