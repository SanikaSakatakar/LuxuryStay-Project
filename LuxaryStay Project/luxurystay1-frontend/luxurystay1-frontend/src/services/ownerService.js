import api from "./api";
import { resolveUploadUrl } from "./uploadService";

// Same fix as hotelService/bookingService: images uploaded via the Upload
// button store a relative "/uploads/xxx.jpg" path that must be resolved to
// the backend origin before use in an <img src>, or it 404s. Also builds
// the same `gallery` array hotelService exposes (cover photo + every
// Hotel.imageUrls entry, deduped) so OwnerHotels can show/edit a real
// multi-photo gallery the same way AdminHotels does.
const toArrayCsv = (s) => (s ? s.split(",").map((a) => a.trim()).filter(Boolean) : []);
const normalize = (h) => {
  const imageUrl = resolveUploadUrl(h.imageUrl);
  const galleryUrls = toArrayCsv(h.imageUrls).map(resolveUploadUrl);
  return {
    ...h,
    imageUrl,
    gallery: [...new Set([imageUrl, ...galleryUrls].filter(Boolean))],
    amenities: toArrayCsv(h.amenities),
  };
};

export async function getMyHotels() {
  const { data } = await api.get("/owner/hotels");
  return data.map(normalize);
}

export async function addMyHotel(payload) {
  const { data } = await api.post("/owner/hotels", {
    ...payload,
    imageUrls: (payload.gallery || []).join(","),
    amenities: (payload.amenities || []).join(","),
  });
  return normalize(data);
}

export async function updateMyHotel(id, payload) {
  const { data } = await api.put(`/owner/hotels/${id}`, {
    ...payload,
    imageUrls: (payload.gallery || []).join(","),
    amenities: (payload.amenities || []).join(","),
  });
  return normalize(data);
}

export async function deleteMyHotel(id) {
  await api.delete(`/owner/hotels/${id}`);
}

export async function getMyHotelBookings() {
  const { data } = await api.get("/owner/bookings");
  return data;
}

export async function acceptBooking(id) {
  const { data } = await api.put(`/owner/bookings/${id}/accept`);
  return data;
}

export async function rejectBooking(id) {
  const { data } = await api.put(`/owner/bookings/${id}/reject`);
  return data;
}

export async function getOwnerAnalytics() {
  const { data } = await api.get("/owner/analytics/summary");
  return data;
}
