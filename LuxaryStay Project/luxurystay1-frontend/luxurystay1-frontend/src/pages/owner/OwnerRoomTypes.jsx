import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FaPlus, FaEdit, FaTrash, FaTimes } from "react-icons/fa";
import OwnerLayout from "../../layouts/OwnerLayout";
import { getMyHotels } from "../../services/ownerService";
import { getRoomTypesForHotel, createRoomType, updateRoomType, deleteRoomType } from "../../services/roomTypeService";

const emptyForm = { hotelId: "", typeName: "Deluxe", description: "", pricePerNight: "", capacity: 2, totalRooms: 5, amenities: [], images: [], available: true };

export default function OwnerRoomTypes() {
  const [hotels, setHotels] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const load = async () => {
    setLoading(true);
    try {
      const myHotels = await getMyHotels();
      setHotels(myHotels);
      // Room types are only exposed per-hotel by the backend, so pull them
      // for each of this owner's hotels and flatten — there's no
      // "all room types for owner X" endpoint, same as OwnerBookings does
      // client-side filtering by hotel id.
      const perHotel = await Promise.all(myHotels.map((h) => getRoomTypesForHotel(h.id).catch(() => [])));
      setRoomTypes(perHotel.flat());
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't load room types");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const openAdd = () => { setEditing(null); setForm({ ...emptyForm, hotelId: hotels[0]?.id || "" }); setModalOpen(true); };
  const openEdit = (rt) => {
    setEditing(rt);
    setForm({ ...rt, hotelId: rt.hotel?.id, amenities: rt.amenities || [], images: rt.images || [] });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      typeName: form.typeName,
      description: form.description,
      pricePerNight: Number(form.pricePerNight),
      capacity: Number(form.capacity),
      totalRooms: Number(form.totalRooms),
      amenities: form.amenities,
      images: form.images,
      available: form.available,
    };
    try {
      if (editing) {
        await updateRoomType(editing.id, payload);
        toast.success("Room type updated");
      } else {
        await createRoomType(form.hotelId, payload);
        toast.success("Room type added");
      }
      setModalOpen(false);
      load();
    } catch (err) {
      // The backend rejects room types for hotels this owner doesn't
      // actually own (403) — surface that clearly instead of a silent failure.
      toast.error(err.response?.data?.message || "Couldn't save room type");
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this room type?")) return;
    try {
      await deleteRoomType(id);
      toast.success("Room type deleted");
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't delete room type");
    }
  };

  return (
    <OwnerLayout>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-white">Room Types</h1>
        <button
          onClick={openAdd}
          disabled={hotels.length === 0}
          className="px-5 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-semibold flex items-center gap-2 hover:scale-105 transition disabled:opacity-50 disabled:hover:scale-100"
        >
          <FaPlus /> Add Room Type
        </button>
      </div>

      {!loading && hotels.length === 0 && (
        <div className="rounded-2xl bg-white/5 border border-white/10 p-8 text-center text-gray-400">
          Add a hotel first — room types belong to a hotel.
        </div>
      )}

      <div className="rounded-2xl bg-white/5 border border-white/10 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-gray-400 border-b border-white/10">
            <tr>
              <th className="p-4">Type</th><th className="p-4">Hotel</th><th className="p-4">Price/Night</th><th className="p-4">Capacity</th><th className="p-4">Total Rooms</th><th className="p-4">Status</th><th className="p-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="p-6 text-center text-gray-400">Loading...</td></tr>
            ) : roomTypes.length === 0 ? (
              hotels.length > 0 && <tr><td colSpan={7} className="p-6 text-center text-gray-400">No room types yet — add one above.</td></tr>
            ) : roomTypes.map((rt) => (
              <tr key={rt.id} className="border-b border-white/5 text-gray-200">
                <td className="p-4">{rt.typeName}</td>
                <td className="p-4">{rt.hotel?.hotelName || "—"}</td>
                <td className="p-4">₹{Number(rt.pricePerNight).toLocaleString("en-IN")}</td>
                <td className="p-4">{rt.capacity}</td>
                <td className="p-4">{rt.totalRooms}</td>
                <td className="p-4">
                  <span className={`text-xs px-2 py-1 rounded-full ${rt.available ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"}`}>
                    {rt.available ? "Available" : "Unavailable"}
                  </span>
                </td>
                <td className="p-4 flex gap-3">
                  <button onClick={() => openEdit(rt)} className="text-amber-400 hover:text-amber-300"><FaEdit /></button>
                  <button onClick={() => handleDelete(rt.id)} className="text-red-400 hover:text-red-300"><FaTrash /></button>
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
              <h2 className="text-xl font-bold text-white">{editing ? "Edit Room Type" : "Add Room Type"}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-white"><FaTimes /></button>
            </div>

            {!editing && (
              <select required value={form.hotelId} onChange={(e) => setForm({ ...form, hotelId: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white outline-none focus:border-amber-400 mb-3">
                <option value="">Select Hotel</option>
                {hotels.map((h) => <option key={h.id} value={h.id}>{h.hotelName}</option>)}
              </select>
            )}

            <select value={form.typeName} onChange={(e) => setForm({ ...form, typeName: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white outline-none focus:border-amber-400 mb-3">
              {["Deluxe", "Suite", "Executive Room", "Family Room"].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <input required type="number" placeholder="Price / night" value={form.pricePerNight}
                onChange={(e) => setForm({ ...form, pricePerNight: e.target.value })}
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400" />
              <input required type="number" min="1" placeholder="Capacity (guests)" value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400" />
            </div>

            <input required type="number" min="0" placeholder="Total rooms of this type" value={form.totalRooms}
              onChange={(e) => setForm({ ...form, totalRooms: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400 mb-3" />
            <p className="text-xs text-gray-500 -mt-2 mb-3">
              This is your total inventory for this room type — LuxuryStay automatically tracks how many are
              actually free for any given date range based on real bookings.
            </p>

            <input placeholder="Amenities (comma separated)" value={form.amenities.join(", ")}
              onChange={(e) => setForm({ ...form, amenities: e.target.value.split(",").map((a) => a.trim()).filter(Boolean) })}
              className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400 mb-3" />

            <input placeholder="Image URLs (comma separated)" value={form.images.join(", ")}
              onChange={(e) => setForm({ ...form, images: e.target.value.split(",").map((a) => a.trim()).filter(Boolean) })}
              className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400 mb-3" />

            <textarea placeholder="Description" rows={2} value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400 mb-3 resize-none" />

            <label className="flex items-center gap-2 text-gray-300 text-sm mb-6">
              <input type="checkbox" checked={form.available} onChange={(e) => setForm({ ...form, available: e.target.checked })} className="accent-amber-400 w-4 h-4" />
              Available for booking
            </label>

            <button type="submit" className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-bold hover:scale-105 transition">
              {editing ? "Save Changes" : "Add Room Type"}
            </button>
          </form>
        </div>
      )}
    </OwnerLayout>
  );
}
