import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FaPlus, FaEdit, FaTrash, FaTimes, FaUpload } from "react-icons/fa";
import OwnerLayout from "../../layouts/OwnerLayout";
import { getMyHotels, addMyHotel, updateMyHotel, deleteMyHotel } from "../../services/ownerService";
import { uploadImage, uploadImages, resolveUploadUrl } from "../../services/uploadService";
import { handleImageError } from "../../utils/imageFallback";

const AMENITY_OPTIONS = ["Free WiFi", "Swimming Pool", "Spa", "Gym", "Free Parking", "Restaurant", "Sea View", "Pet Friendly", "Breakfast Included", "AC Rooms", "Family Friendly", "Bar"];

const emptyForm = {
  hotelName: "", city: "", address: "", pricePerNight: "", rating: 4, description: "",
  imageUrl: "", gallery: [], available: true, amenities: [], category: "BUDGET", discountPercent: 0, availableRooms: 10,
  latitude: "", longitude: "",
};

export default function OwnerHotels() {
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setHotels(await getMyHotels());
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't load your hotels");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const openAdd = () => { setEditing(null); setForm(emptyForm); setModalOpen(true); };
  const openEdit = (h) => {
    setEditing(h);
    setForm({ ...h, amenities: h.amenities || [], gallery: h.gallery?.length ? h.gallery : (h.imageUrl ? [h.imageUrl] : []) });
    setModalOpen(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImage(file);
      setForm((f) => ({ ...f, imageUrl: url, gallery: [url, ...f.gallery.filter((g) => g !== f.imageUrl)] }));
      toast.success("Image uploaded");
    } catch (err) {
      toast.error(err.response?.data?.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleGalleryUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      const urls = await uploadImages(files);
      setForm((f) => ({ ...f, gallery: [...f.gallery, ...urls] }));
      toast.success(`${urls.length} photo${urls.length > 1 ? "s" : ""} added to gallery`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const removeGalleryPhoto = (url) => {
    setForm((f) => ({ ...f, gallery: f.gallery.filter((g) => g !== url) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Same safeguard as Admin's Hotel Management, since owners now have the
    // same self-service power: block saving without a real image so hotels
    // never end up showing "Image unavailable" on the listing page.
    const img = form.imageUrl?.trim() || "";
    if (!img) {
      toast.error("Add a hotel image before saving — use Upload or paste a full image URL");
      return;
    }
    if (!img.startsWith("http") && !img.startsWith("/uploads") && !img.startsWith("/hotel-images")) {
      toast.error("Image URL must be a full link (https://...) or uploaded via the Upload button");
      return;
    }

    const gallery = [img, ...form.gallery.filter((g) => g !== img)];

    const payload = {
      ...form,
      gallery,
      pricePerNight: Number(form.pricePerNight),
      rating: Number(form.rating),
      discountPercent: Number(form.discountPercent),
      availableRooms: Number(form.availableRooms),
      latitude: form.latitude ? Number(form.latitude) : null,
      longitude: form.longitude ? Number(form.longitude) : null,
    };
    try {
      if (editing) {
        await updateMyHotel(editing.id, payload);
        toast.success("Hotel updated");
      } else {
        // No more "pending admin approval" — owners have full hotel
        // control now, same as Admin's Hotel Management.
        await addMyHotel(payload);
        toast.success("Hotel added");
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't save hotel");
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this hotel?")) return;
    try {
      await deleteMyHotel(id);
      toast.success("Hotel deleted");
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't delete hotel");
    }
  };

  return (
    <OwnerLayout>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-white">My Hotels</h1>
        <button onClick={openAdd} className="px-5 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-semibold flex items-center gap-2 hover:scale-105 transition">
          <FaPlus /> Add Hotel
        </button>
      </div>

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : hotels.length === 0 ? (
        <p className="text-gray-400">You haven't added any hotels yet.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {hotels.map((h) => (
            <div key={h.id} className="rounded-2xl bg-white/5 border border-white/10 overflow-hidden">
              <img src={h.imageUrl} alt={h.hotelName} onError={handleImageError} className="h-40 w-full object-cover" />
              <div className="p-4">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-white font-semibold">{h.hotelName}</h3>
                </div>
                <p className="text-gray-400 text-sm">{h.city} · ₹{h.pricePerNight}/night</p>
                <div className="flex gap-3 mt-3">
                  <button onClick={() => openEdit(h)} className="text-amber-400 hover:text-amber-300"><FaEdit /></button>
                  <button onClick={() => handleDelete(h.id)} className="text-red-400 hover:text-red-300"><FaTrash /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-6" onClick={() => setModalOpen(false)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit} className="bg-[#0f1420] border border-white/10 rounded-3xl p-8 w-full max-w-lg max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">{editing ? "Edit Hotel" : "Add Hotel"}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-gray-400 hover:text-white"><FaTimes /></button>
            </div>

            {[
              { key: "hotelName", label: "Hotel Name" },
              { key: "city", label: "City" },
              { key: "address", label: "Address" },
              { key: "imageUrl", label: "Image URL (https://...) — or use Upload below" },
            ].map((f) => (
              <input key={f.key} required placeholder={f.label} value={form[f.key]}
                onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400 mb-3" />
            ))}

            <label className="flex items-center gap-2 text-xs text-gray-400 mb-3 cursor-pointer">
              <FaUpload />
              <span>{uploading ? "Uploading..." : "Or upload a cover photo"}</span>
              <input type="file" accept="image/*" className="hidden" disabled={uploading} onChange={handleImageUpload} />
            </label>

            {form.imageUrl && (
              <div className="mb-3">
                <img
                  src={resolveUploadUrl(form.imageUrl)}
                  onError={handleImageError}
                  alt="Preview"
                  className="w-full h-32 object-cover rounded-xl border border-white/10"
                />
              </div>
            )}

            <label className="flex items-center gap-2 text-xs text-gray-400 mb-3 cursor-pointer">
              <FaUpload />
              <span>{uploading ? "Uploading..." : "Add gallery photos (optional, multiple allowed)"}</span>
              <input type="file" accept="image/*" multiple className="hidden" disabled={uploading} onChange={handleGalleryUpload} />
            </label>

            {form.gallery.filter((g) => g !== form.imageUrl).length > 0 && (
              <div className="grid grid-cols-4 gap-2 mb-3">
                {form.gallery.filter((g) => g !== form.imageUrl).map((g) => (
                  <div key={g} className="relative group">
                    <img
                      src={resolveUploadUrl(g)}
                      onError={handleImageError}
                      alt=""
                      className="w-full h-16 object-cover rounded-lg border border-white/10"
                    />
                    <button
                      type="button"
                      onClick={() => removeGalleryPhoto(g)}
                      className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                      aria-label="Remove photo"
                    >
                      <FaTimes />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white outline-none focus:border-amber-400 mb-3">
              {["BUDGET", "LUXURY", "RESORT", "VILLA", "BEACH", "FAMILY", "BUSINESS"].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <input required type="number" placeholder="Price / night" value={form.pricePerNight}
                onChange={(e) => setForm({ ...form, pricePerNight: e.target.value })}
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400" />
              <input required type="number" step="0.1" min="0" max="5" placeholder="Rating" value={form.rating}
                onChange={(e) => setForm({ ...form, rating: e.target.value })}
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400" />
            </div>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <input type="number" placeholder="Discount %" value={form.discountPercent}
                onChange={(e) => setForm({ ...form, discountPercent: e.target.value })}
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400" />
              <input type="number" placeholder="Available rooms" value={form.availableRooms}
                onChange={(e) => setForm({ ...form, availableRooms: e.target.value })}
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400" />
            </div>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <input type="number" step="any" placeholder="Latitude (for Maps)" value={form.latitude || ""}
                onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400" />
              <input type="number" step="any" placeholder="Longitude (for Maps)" value={form.longitude || ""}
                onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400" />
            </div>

            <textarea placeholder="Description" rows={3} value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400 mb-3 resize-none" />

            <p className="text-xs text-gray-400 mb-2">Amenities</p>
            <div className="grid grid-cols-2 gap-2 mb-4">
              {AMENITY_OPTIONS.map((a) => (
                <label key={a} className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.amenities.includes(a)}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        amenities: e.target.checked ? [...f.amenities, a] : f.amenities.filter((x) => x !== a),
                      }))
                    }
                    className="accent-amber-400 w-4 h-4"
                  />
                  {a}
                </label>
              ))}
            </div>

            <label className="flex items-center gap-2 text-gray-300 text-sm mb-6">
              <input type="checkbox" checked={form.available} onChange={(e) => setForm({ ...form, available: e.target.checked })} className="accent-amber-400 w-4 h-4" />
              Available for booking
            </label>

            <button type="submit" className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-bold hover:scale-105 transition">
              {editing ? "Save Changes" : "Add Hotel"}
            </button>
          </form>
        </div>
      )}
    </OwnerLayout>
  );
}
