import api from "./api";
import { resolveUploadUrl } from "./uploadService";

// Uploaded hotel photos come back as relative "/uploads/xxx.jpg" paths on
// the nested `hotel` object here too (this response doesn't go through
// hotelService's normalize()) — resolve it the same way, or booking cards
// for admin-uploaded hotels show "Image unavailable" on My Bookings.
const resolveHotelImage = (hotel) =>
  hotel ? { ...hotel, imageUrl: resolveUploadUrl(hotel.imageUrl) } : hotel;

export async function getMyBookings(email) {
  const { data } = await api.get(`/bookings/email/${encodeURIComponent(email)}`);
  return data
    .map((b) => ({
      id: b.id,
      hotelId: b.hotel?.id,
      hotel: resolveHotelImage(b.hotel),
      roomType: b.roomType,
      checkInDate: b.checkInDate,
      checkOutDate: b.checkOutDate,
      totalPrice: b.totalPrice,
      discountAmount: b.discountAmount || 0,
      couponCode: b.couponCode,
      bookingStatus: b.bookingStatus,
      // Admin approval status: PENDING / APPROVED / REJECTED. Pre-existing
      // bookings from before this field existed read back as null — treat
      // that the same as PENDING everywhere in the UI.
      adminStatus: b.adminStatus || "PENDING",
      guests: b.guests || 1,
      cancelledAt: b.cancelledAt,
      cancellationReason: b.cancellationReason,
      createdAt: b.createdAt || b.checkInDate,
    }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function createBooking({ hotelId, roomTypeId, userId, checkInDate, checkOutDate, totalPrice, discountAmount, couponCode, guests, numberOfRooms }) {
  const { data } = await api.post("/bookings", {
    hotel: { id: hotelId },
    roomType: roomTypeId ? { id: roomTypeId } : null,
    user: { id: userId },
    checkInDate,
    checkOutDate,
    totalPrice,
    discountAmount: discountAmount || 0,
    couponCode: couponCode || null,
    guests,
    numberOfRooms: numberOfRooms || 1,
    bookingStatus: "PENDING",
  });
  return data;
}

export async function updateBookingStatus(booking, newStatus) {
  const { data } = await api.put(`/bookings/${booking.id}`, {
    checkInDate: booking.checkInDate,
    checkOutDate: booking.checkOutDate,
    totalPrice: booking.totalPrice,
    guests: booking.guests,
    bookingStatus: newStatus,
  });
  return data;
}

export async function cancelBooking(booking) {
  return updateBookingStatus(booking, "CANCELLED");
}

export function invoiceUrl(bookingId) {
  return `http://localhost:8080/api/bookings/${bookingId}/invoice`;
}

export async function getAllBookingsAdmin() {
  const { data } = await api.get("/bookings");
  return data
    .map((b) => ({
      id: b.id,
      hotelId: b.hotel?.id,
      hotelName: b.hotel?.hotelName || "Unknown Hotel",
      hotel: resolveHotelImage(b.hotel),
      userName: b.user?.fullName || "Unknown User",
      userEmail: b.user?.email || "",
      checkInDate: b.checkInDate,
      checkOutDate: b.checkOutDate,
      guests: b.guests || 1,
      totalPrice: b.totalPrice,
      bookingStatus: b.bookingStatus,
      adminStatus: b.adminStatus || "PENDING",
      createdAt: b.createdAt,
      cancellationReason: b.cancellationReason,
    }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

// ADMIN: approve / reject a pending booking. Only ADMIN-role users can call
// these (enforced server-side with @PreAuthorize("hasRole('ADMIN')")).
export async function approveBooking(bookingId) {
  const { data } = await api.put(`/bookings/${bookingId}/approve`);
  return data;
}

export async function rejectBooking(bookingId, reason) {
  const { data } = await api.put(`/bookings/${bookingId}/reject`, { reason: reason || "Rejected by admin" });
  return data;
}

export async function cancelBookingById(bookingId, reason) {
  const { data } = await api.put(`/bookings/${bookingId}/cancel`, { reason });
  return data;
}

export async function modifyBooking(bookingId, { checkInDate, checkOutDate, guests }) {
  const { data } = await api.put(`/bookings/${bookingId}/modify`, { checkInDate, checkOutDate, guests });
  return data;
}

export async function getBookingTimeline(bookingId) {
  const { data } = await api.get(`/bookings/${bookingId}/timeline`);
  return data;
}

// Real backend inventory check for a room type + date range — the same
// numbers the server enforces when the booking is actually created.
export async function checkRoomAvailability(roomTypeId, checkInDate, checkOutDate) {
  const { data } = await api.get("/bookings/availability", {
    params: { roomTypeId, checkIn: checkInDate, checkOut: checkOutDate },
  });
  return data.availableRooms;
}
