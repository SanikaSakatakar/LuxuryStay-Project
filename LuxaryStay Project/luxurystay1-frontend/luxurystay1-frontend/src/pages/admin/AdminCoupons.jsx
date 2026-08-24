import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FaPlus, FaEdit, FaTrash, FaTimes } from "react-icons/fa";
import AdminLayout from "../../layouts/AdminLayout";
import { getAllCoupons, createCoupon, updateCoupon, deleteCoupon } from "../../services/couponService";

const emptyForm = {
  code: "", description: "", discountType: "PERCENTAGE", discountValue: "",
  minBookingAmount: 0, maxDiscountAmount: "", validFrom: "", validTill: "",
  usageLimit: "", offerType: "GENERAL", active: true,
};

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const load = async () => {
    setLoading(true);
    try {
      setCoupons(await getAllCoupons());
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't load coupons");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const openAdd = () => { setEditing(null); setForm(emptyForm); setModalOpen(true); };
  const openEdit = (c) => { setEditing(c); setForm({ ...emptyForm, ...c }); setModalOpen(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      discountValue: Number(form.discountValue),
      minBookingAmount: Number(form.minBookingAmount) || 0,
      maxDiscountAmount: form.maxDiscountAmount ? Number(form.maxDiscountAmount) : null,
      usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
      validFrom: form.validFrom || null,
      validTill: form.validTill || null,
    };
    try {
      if (editing) {
        await updateCoupon(editing.id, payload);
        toast.success("Coupon updated");
      } else {
        await createCoupon(payload);
        toast.success("Coupon created");
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't save coupon");
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this coupon?")) return;
    try {
      await deleteCoupon(id);
      toast.success("Coupon deleted");
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't delete coupon");
    }
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-white">Coupons &amp; Offers</h1>
        <button onClick={openAdd} className="px-5 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-semibold flex items-center gap-2 hover:scale-105 transition">
          <FaPlus /> Add Coupon
        </button>
      </div>

      <div className="rounded-2xl bg-white/5 border border-white/10 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-gray-400 border-b border-white/10">
            <tr>
              <th className="p-4">Code</th><th className="p-4">Type</th><th className="p-4">Discount</th><th className="p-4">Offer</th><th className="p-4">Used</th><th className="p-4">Status</th><th className="p-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="p-6 text-center text-gray-400">Loading...</td></tr>
            ) : coupons.length === 0 ? (
              <tr><td colSpan={7} className="p-6 text-center text-gray-400">No coupons yet.</td></tr>
            ) : coupons.map((c) => (
              <tr key={c.id} className="border-b border-white/5 text-gray-200">
                <td className="p-4 font-semibold">{c.code}</td>
                <td className="p-4">{c.discountType}</td>
                <td className="p-4">{c.discountType === "PERCENTAGE" ? `${c.discountValue}%` : `₹${c.discountValue}`}</td>
                <td className="p-4">{c.offerType}</td>
                <td className="p-4">{c.timesUsed}{c.usageLimit ? ` / ${c.usageLimit}` : ""}</td>
                <td className="p-4">
                  <span className={`text-xs px-2 py-1 rounded-full ${c.active ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"}`}>
                    {c.active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="p-4 flex gap-3">
                  <button onClick={() => openEdit(c)} className="text-amber-400 hover:text-amber-300"><FaEdit /></button>
                  <button onClick={() => handleDelete(c.id)} className="text-red-400 hover:text-red-300"><FaTrash /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6" onClick={() => setModalOpen(false)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit} className="bg-[#0f1420] border border-white/10 rounded-3xl p-8 w-full max-w-lg max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">{editing ? "Edit Coupon" : "Add Coupon"}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-white"><FaTimes /></button>
            </div>

            <input required placeholder="Coupon Code (e.g. FLAT500)" value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400 mb-3" />

            <input placeholder="Description" value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400 mb-3" />

            <div className="grid grid-cols-2 gap-3 mb-3">
              <select value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })}
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white outline-none focus:border-amber-400">
                <option value="PERCENTAGE">Percentage</option>
                <option value="FLAT">Flat Amount</option>
              </select>
              <input required type="number" placeholder="Discount value" value={form.discountValue}
                onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400" />
            </div>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <input type="number" placeholder="Min booking amount" value={form.minBookingAmount}
                onChange={(e) => setForm({ ...form, minBookingAmount: e.target.value })}
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400" />
              <input type="number" placeholder="Max discount (for %)" value={form.maxDiscountAmount || ""}
                onChange={(e) => setForm({ ...form, maxDiscountAmount: e.target.value })}
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400" />
            </div>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <input type="date" value={form.validFrom || ""} onChange={(e) => setForm({ ...form, validFrom: e.target.value })}
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white outline-none focus:border-amber-400" />
              <input type="date" value={form.validTill || ""} onChange={(e) => setForm({ ...form, validTill: e.target.value })}
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white outline-none focus:border-amber-400" />
            </div>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <select value={form.offerType} onChange={(e) => setForm({ ...form, offerType: e.target.value })}
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white outline-none focus:border-amber-400">
                <option value="GENERAL">General</option>
                <option value="FLASH_SALE">Flash Sale</option>
                <option value="SEASONAL">Seasonal</option>
              </select>
              <input type="number" placeholder="Usage limit" value={form.usageLimit || ""}
                onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400" />
            </div>

            <label className="flex items-center gap-2 text-gray-300 text-sm mb-6">
              <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="accent-amber-400 w-4 h-4" />
              Active
            </label>

            <button type="submit" className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-bold hover:scale-105 transition">
              {editing ? "Save Changes" : "Create Coupon"}
            </button>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}
