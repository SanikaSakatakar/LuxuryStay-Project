import api from "./api";
import { resolveUploadUrl } from "./uploadService";

// Backend Hotel entity stores amenities as a comma-separated string;
// the UI works with an array. These two helpers convert at the boundary.
const toArray = (amenities) =>
  amenities ? amenities.split(",").map((a) => a.trim()).filter(Boolean) : [];
const toCsv = (amenities) => (Array.isArray(amenities) ? amenities.join(",") : amenities || "");

// ROOT CAUSE of "Image unavailable" on some hotel cards: hotels whose photo
// was set via the /api/uploads/image endpoint store a *relative* path
// (e.g. "/uploads/xxxx.jpg") on Hotel.imageUrl. Every screen renders that
// value directly in an <img src>, which the browser resolves against the
// *frontend's* own origin (e.g. http://localhost:5173/uploads/xxxx.jpg)
// instead of the backend that actually serves the file — a guaranteed 404.
// Hotels seeded with a full https:// URL (picsum.photos) never showed this
// bug, which is why only *some* cards were broken. Resolving it once here,
// at the service boundary, means every page (HotelCard, HotelDetails,
// Booking, Compare, Dashboard, Admin/Owner hotel tables) gets a working
// absolute URL for free without needing to change each consumer.
//
// Gallery: backend stores the full photo set as a comma-separated
// Hotel.imageUrls string (same pattern as RoomType/Review). Split + resolve
// each one, always include the cover photo, and de-dupe so a hotel with
// only a single photo still gets a clean one-item gallery instead of
// blank/duplicate thumbnails.
const normalize = (hotel) => {
  const imageUrl = resolveUploadUrl(hotel.imageUrl);
  const galleryUrls = toArray(hotel.imageUrls).map(resolveUploadUrl);
  const gallery = [...new Set([imageUrl, ...galleryUrls].filter(Boolean))];
  return {
    ...hotel,
    imageUrl,
    amenities: toArray(hotel.amenities),
    gallery,
  };
};

// Backend has no query-param filtering/pagination — fetch everything once
// and do search/filter/sort/paginate client-side, same contract the UI
// already expects.
//
// filters.forAdmin=true hits the admin-only /hotels/admin/all endpoint,
// which (unlike the public one) also returns hotels still pending owner
// approval — the admin table needs to see & act on those; the public site
// must never show them (enforced server-side, not just hidden in the UI).
export async function getHotels(filters = {}) {
  const { data } = await api.get(filters.forAdmin ? "/hotels/admin/all" : "/hotels");
  let hotels = data.map(normalize);

  if (filters.search) {
    const q = filters.search.toLowerCase();
    hotels = hotels.filter(
      (h) => h.hotelName.toLowerCase().includes(q) || h.city.toLowerCase().includes(q)
    );
  }
  if (filters.city) {
    hotels = hotels.filter((h) => h.city.toLowerCase() === filters.city.toLowerCase());
  }
  if (filters.minPrice != null) hotels = hotels.filter((h) => h.pricePerNight >= filters.minPrice);
  if (filters.maxPrice != null) hotels = hotels.filter((h) => h.pricePerNight <= filters.maxPrice);
  if (filters.minRating) hotels = hotels.filter((h) => (h.rating || 0) >= filters.minRating);
  if (filters.availableOnly) hotels = hotels.filter((h) => h.available);
  if (filters.amenity) {
    const a = filters.amenity.toLowerCase();
    hotels = hotels.filter((h) => h.amenities.some((am) => am.toLowerCase().includes(a)));
  }
  if (filters.category) {
    hotels = hotels.filter((h) => h.category === filters.category);
  }
  if (filters.status === "active") hotels = hotels.filter((h) => h.available);
  if (filters.status === "inactive") hotels = hotels.filter((h) => !h.available);
  if (filters.status === "pending") hotels = hotels.filter((h) => h.owner && !h.approved);

  if (filters.sortBy === "price_low") hotels = [...hotels].sort((a, b) => a.pricePerNight - b.pricePerNight);
  if (filters.sortBy === "price_high") hotels = [...hotels].sort((a, b) => b.pricePerNight - a.pricePerNight);
  if (filters.sortBy === "rating") hotels = [...hotels].sort((a, b) => (b.rating || 0) - (a.rating || 0));

  const page = filters.page || 1;
  const pageSize = filters.pageSize || 6;
  const total = hotels.length;
  const start = (page - 1) * pageSize;
  const paged = hotels.slice(start, start + pageSize);

  return { data: paged, total, page, pageSize, totalPages: Math.ceil(total / pageSize) || 1 };
}

export async function getHotelById(id) {
  const { data } = await api.get(`/hotels/${id}`);
  return normalize(data);
}

export async function getCities() {
  const { data } = await api.get("/hotels");
  // Hotels with a blank/missing city (e.g. incomplete admin entries) must
  // not leak an empty option into the filter dropdown.
  const cities = data.map((h) => (h.city || "").trim()).filter(Boolean);
  return [...new Set(cities)].sort();
}

// payload.gallery (array of image urls, absolute or /uploads/xxx relative)
// -> Hotel.imageUrls (csv) on the wire. payload.imageUrl is still honoured
// as the cover photo; the backend fills in whichever of the two is missing.
export async function createHotel(payload) {
  const { data } = await api.post("/hotels", {
    ...payload,
    amenities: toCsv(payload.amenities),
    imageUrls: toCsv(payload.gallery),
  });
  return normalize(data);
}

export async function updateHotel(id, payload) {
  const { data } = await api.put(`/hotels/${id}`, {
    ...payload,
    amenities: toCsv(payload.amenities),
    imageUrls: toCsv(payload.gallery),
  });
  return normalize(data);
}

export async function deleteHotel(id) {
  await api.delete(`/hotels/${id}`);
  return { success: true };
}

// ---- Smart Search (backend-side multi-field filter) ----
export async function smartSearchHotels({ keyword, city, minPrice, maxPrice, minRating, amenity }) {
  const { data } = await api.get("/hotels/search", {
    params: { keyword, city, minPrice, maxPrice, minRating, amenity },
  });
  return data.map(normalize);
}

// ---- AI Recommendations ----
export async function getRecommendedHotels(email, limit = 6) {
  const { data } = await api.get(`/hotels/recommendations/${encodeURIComponent(email)}`, {
    params: { limit },
  });
  return data.map(normalize);
}
