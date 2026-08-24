import api from "./api";
import { getAllBookingsAdmin } from "./bookingService";
import { getAllUsers } from "./userService";
import { resolveUploadUrl } from "./uploadService";

export async function getAdminStats() {
  const [{ data: rawHotels }, bookings, users] = await Promise.all([
    api.get("/hotels"),
    getAllBookingsAdmin(),
    getAllUsers(),
  ]);
  // Raw API response — resolve relative /uploads/... image paths the same
  // way hotelService does, so topHotels renders correctly wherever it's
  // displayed instead of only working for hotels with an external https URL.
  const hotels = rawHotels.map((h) => ({ ...h, imageUrl: resolveUploadUrl(h.imageUrl) }));

  const revenue = bookings
    .filter((b) => b.bookingStatus !== "CANCELLED")
    .reduce((sum, b) => sum + (b.totalPrice || 0), 0);

  return {
    totalHotels: hotels.length,
    totalUsers: users.length,
    totalBookings: bookings.length,
    totalRevenue: revenue,
    confirmedBookings: bookings.filter((b) => b.bookingStatus === "CONFIRMED").length,
    cancelledBookings: bookings.filter((b) => b.bookingStatus === "CANCELLED").length,
    topHotels: [...hotels].sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 5),
  };
}
