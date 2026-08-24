import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { FaPlus, FaEdit, FaTrash, FaTimes, FaUpload, FaCheck, FaSearch, FaToggleOn, FaToggleOff } from "react-icons/fa";
import AdminLayout from "../../layouts/AdminLayout";
import { getHotels, createHotel, updateHotel, deleteHotel } from "../../services/hotelService";
import { uploadImage, uploadImages, resolveUploadUrl } from "../../services/uploadService";
import { handleImageError } from "../../utils/imageFallback";

const CATEGORIES = ["BUDGET", "LUXURY", "RESORT", "VILLA", "BEACH", "FAMILY", "BUSINESS"];
const AMENITY_OPTIONS = ["Free WiFi", "Swimming Pool", "Spa", "Gym", "Free Parking", "Restaurant", "Sea View", "Pet Friendly", "Breakfast Included", "AC Rooms", "Family Friendly", "Bar"];

// gallery: every photo (cover + extras) as one flat array — gallery[0] is
// always treated as the cover photo shown on hotel cards/listings.
const emptyForm = { hotelName: "", city: "", address: "", pricePerNight: "", rating: 4, description: "", imageUrl: "", gallery: [], available: true, amenities: [], category: "BUDGET", latitude: "", longitude: "" };

export default function AdminHotels() {
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [uploading, setUploading] = useState(false);

  const [loadError, setLoadError] = useState(null);

  // Search / filter / sort — all client-side over the full admin hotel
  // list (same "fetch once, filter locally" contract hotelService.getHotels
  // already uses elsewhere; the admin list is small enough this scales fine).
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("");

  const load = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      // forAdmin: true -> /hotels/admin/all, so pending owner submissions
      // show up here even though the public site correctly hides them.
      const res = await getHotels({ forAdmin: true, pageSize: 999 });
      setHotels(res.data);
    } catch (err) {
      setLoadError(err.response?.data?.message || "Couldn't load hotels");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const cities = useMemo(() => [...new Set(hotels.map((h) => h.city).filter(Boolean))].sort(), [hotels]);

  const visibleHotels = useMemo(() => {
    let list = hotels;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((h) => h.hotelName.toLowerCase().includes(q) || h.city.toLowerCase().includes(q));
    }
    if (cityFilter) list = list.filter((h) => h.city === cityFilter);
    if (categoryFilter) list = list.filter((h) => h.category === categoryFilter);
    if (statusFilter === "active") list = list.filter((h) => h.available);
    if (statusFilter === "inactive") list = list.filter((h) => !h.available);
    if (statusFilter === "pending") list = list.filter((h) => h.owner && !h.approved);
    if (sortBy === "price_low") list = [...list].sort((a, b) => a.pricePerNight - b.pricePerNight);
    if (sortBy === "price_high") list = [...list].sort((a, b) => b.pricePerNight - a.pricePerNight);
    if (sortBy === "rating") list = [...list].sort((a, b) => (b.rating || 0) - (a.rating || 0));
    if (sortBy === "name") list = [...list].sort((a, b) => a.hotelName.localeCompare(b.hotelName));
    return list;
  }, [hotels, search, cityFilter, categoryFilter, statusFilter, sortBy]);

  const openAdd = () => { setEditing(null); setForm(emptyForm); setModalOpen(true); };
  const openEdit = (h) => {
    setEditing(h);
    // h.gallery already includes the cover photo (see hotelService.normalize) — that's the
    // full photo set this form edits; h.imageUrl on its own would drop every extra photo.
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

  // Extra gallery photos (beyond the single cover photo above) — hotel
  // details page shows all of these plus the cover in its image gallery.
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

    // Guard against the exact bug that produced Palm Inn / Silver Resort /
    // Golden Grand Hotel with broken images: someone typing an arbitrary,
    // non-URL string into the Image URL box instead of using Upload. This
    // doesn't verify the image actually loads (that needs a network round
    // trip we don't want to block saving on) but it does stop obviously
    // invalid values — the live preview below the field is what catches the
    // rest, since a real 404 will visibly show the fallback before saving.
    const img = form.imageUrl?.trim() || "";
    if (!img) {
      toast.error("Add a hotel image before saving — use Upload or paste a full image URL");
      return;
    }
    if (!img.startsWith("http") && !img.startsWith("/uploads") && !img.startsWith("/hotel-images")) {
      toast.error("Image URL must be a full link (https://...) or uploaded via the Upload button");
      return;
    }

    // The cover photo box can also be hand-typed (not just uploaded) — make
    // sure it's always included in the gallery sent to the backend even if
    // the user never touched the gallery upload control.
    const gallery = [img, ...form.gallery.filter((g) => g !== img)];

    const payload = {
      ...form,
      gallery,
      pricePerNight: Number(form.pricePerNight),
      rating: Number(form.rating),
      latitude: form.latitude ? Number(form.latitude) : null,
      longitude: form.longitude ? Number(form.longitude) : null,
    };
    try {
      if (editing) {
        await updateHotel(editing.id, payload);
        toast.success("Hotel updated");
      } else {
        await createHotel(payload);
        toast.success("Hotel added");
      }
      setModalOpen(false);
      load();
    } catch (err) {
      const fieldErrors = err.response?.data?.errors;
      const msg = fieldErrors
        ? Object.values(fieldErrors).join(", ")
        : err.response?.data?.message || "Couldn't save hotel";
      toast.error(msg);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this hotel?")) return;
    try {
      await deleteHotel(id);
      toast.success("Hotel deleted");
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't delete hotel");
    }
  };

  const handleApprove = async (h) => {
    try {
      await updateHotel(h.id, { ...h, approved: true });
      toast.success(`${h.hotelName} approved and now publicly listed`);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't approve hotel");
    }
  };

  // Quick toggle from the table — flips available without opening the full
  // edit form. Deactivating hides the hotel from the public search results'
  // "book now" flow (backend now rejects bookings for unavailable hotels
  // too, not just the UI) while keeping it listed for admin to re-enable.
  const handleToggleStatus = async (h) => {
    try {
      await updateHotel(h.id, { ...h, available: !h.available });
      toast.success(`${h.hotelName} ${h.available ? "deactivated" : "activated"}`);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't update status");
    }
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold text-white">Manage Hotels</h1>
        <button onClick={openAdd} className="px-5 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-semibold flex items-center gap-2 hover:scale-105 transition">
          <FaPlus /> Add Hotel
        </button>
      </div>

      {/* Search / filter / sort toolbar */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-[220px]">
          <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-sm" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search hotel name or city..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400 text-sm"
          />
        </div>
        <select value={cityFilter} onChange={(e) => setCityFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white outline-none focus:border-amber-400 text-sm">
          <option value="">All Cities</option>
          {cities.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white outline-none focus:border-amber-400 text-sm">
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white outline-none focus:border-amber-400 text-sm">
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="pending">Pending Approval</option>
        </select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white outline-none focus:border-amber-400 text-sm">
          <option value="">Sort: Default</option>
          <option value="name">Name (A–Z)</option>
          <option value="price_low">Price: Low to High</option>
          <option value="price_high">Price: High to Low</option>
          <option value="rating">Rating: High to Low</option>
        </select>
      </div>

      <div className="rounded-2xl bg-white/5 border border-white/10 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-gray-400 border-b border-white/10">
            <tr>
              <th className="p-4">Hotel</th><th className="p-4">City</th><th className="p-4">Category</th><th className="p-4">Price</th><th className="p-4">Rating</th><th className="p-4">Status</th><th className="p-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="p-6 text-center text-gray-400">Loading...</td></tr>
            ) : loadError ? (
              <tr><td colSpan={7} className="p-6 text-center text-red-400">{loadError}</td></tr>
            ) : visibleHotels.length === 0 ? (
              <tr><td colSpan={7} className="p-6 text-center text-gray-400">No hotels match these filters.</td></tr>
            ) : visibleHotels.map((h) => (
              <tr key={h.id} className="border-b border-white/5 text-gray-200">
                <td className="p-4 flex items-center gap-3">
                  <img src={h.imageUrl} className="w-10 h-10 rounded-lg object-cover" onError={handleImageError} alt="" /> {h.hotelName}
                </td>
                <td className="p-4">{h.city}</td>
                <td className="p-4 text-gray-400 text-xs">{h.category || "—"}</td>
                <td className="p-4">₹{h.pricePerNight.toLocaleString("en-IN")}</td>
                <td className="p-4">{h.rating}</td>
                <td className="p-4">
                  <span className={`text-xs px-2 py-1 rounded-full ${h.available ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"}`}>
                    {h.available ? "Available" : "Sold Out"}
                  </span>
                  {h.owner && !h.approved && (
                    <span className="ml-2 text-xs px-2 py-1 rounded-full bg-amber-500/20 text-amber-400">Owner submission — pending</span>
                  )}
                </td>
                <td className="p-4 flex gap-3 items-center">
                  {h.owner && !h.approved && (
                    <button onClick={() => handleApprove(h)} title="Approve" className="text-emerald-400 hover:text-emerald-300"><FaCheck /></button>
                  )}
                  <button onClick={() => handleToggleStatus(h)} title={h.available ? "Deactivate" : "Activate"} className={h.available ? "text-emerald-400 hover:text-emerald-300" : "text-gray-500 hover:text-gray-300"}>
                    {h.available ? <FaToggleOn size={20} /> : <FaToggleOff size={20} />}
                  </button>
                  <button onClick={() => openEdit(h)} className="text-amber-400 hover:text-amber-300"><FaEdit /></button>
                  <button onClick={() => handleDelete(h.id)} className="text-red-400 hover:text-red-300"><FaTrash /></button>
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

            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white outline-none focus:border-amber-400 mb-3">
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>

            <label className="flex items-center gap-2 text-xs text-gray-400 mb-3 cursor-pointer">
              <FaUpload />
              <span>{uploading ? "Uploading..." : "Or upload a cover photo from your computer"}</span>
              <input type="file" accept="image/*" className="hidden" disabled={uploading} onChange={handleImageUpload} />
            </label>

            {/* Live preview: catches a broken/mistyped image URL before the
                hotel is saved, instead of finding out on the hotel listing
                page later (as happened with Palm Inn / Silver Resort). */}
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

            {/* Gallery — extra photos shown on the hotel details page
                alongside the cover photo above. Fully optional. */}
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

            <div className="grid grid-cols-2 gap-3 mb-3">
              <input required type="number" placeholder="Price / night" value={form.pricePerNight}
                onChange={(e) => setForm({ ...form, pricePerNight: e.target.value })}
                className="px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400" />
              <input required type="number" step="0.1" min="0" max="5" placeholder="Rating" value={form.rating}
                onChange={(e) => setForm({ ...form, rating: e.target.value })}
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
    </AdminLayout>
  );
}
