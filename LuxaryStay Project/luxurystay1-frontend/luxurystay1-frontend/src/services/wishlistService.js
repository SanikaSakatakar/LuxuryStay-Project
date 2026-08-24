import api from "./api";
import { resolveUploadUrl } from "./uploadService";

// This endpoint's nested `hotel` objects never go through hotelService's
// normalize() — without this, any hotel whose photo is a relative
// "/uploads/..." or "/hotel-images/..." path (i.e. every uploaded or
// seeded hotel, as opposed to an external https:// URL) shows "Image
// unavailable" specifically on the Dashboard's Wishlist tab, even though
// the exact same hotel's image displays fine on the main Hotels page.
const resolveHotelImage = (hotel) =>
  hotel ? { ...hotel, imageUrl: resolveUploadUrl(hotel.imageUrl) } : hotel;

export async function getWishlist() {
  const { data } = await api.get("/wishlist");
  return data.map((w) => w.hotel.id);
}

export async function getWishlistHotels() {
  const { data } = await api.get("/wishlist");
  return data.map((w) => resolveHotelImage(w.hotel));
}

export async function toggleWishlist(hotelId, isWishlisted) {
  if (isWishlisted) {
    await api.delete(`/wishlist/${hotelId}`);
  } else {
    await api.post(`/wishlist/${hotelId}`);
  }
  const { data } = await api.get("/wishlist");
  return data.map((w) => w.hotel.id);
}
