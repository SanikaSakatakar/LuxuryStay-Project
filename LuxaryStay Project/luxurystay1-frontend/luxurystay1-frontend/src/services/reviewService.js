import api from "./api";

export async function getReviewsForHotel(hotelId) {
  const { data } = await api.get(`/reviews/hotel/${hotelId}`);
  return data.map((r) => ({
    id: r.id,
    hotelId,
    userName: r.user?.fullName || "Guest",
    rating: r.rating,
    comment: r.comment,
    likeCount: r.likeCount || 0,
    reported: r.reported || false,
    verifiedStay: r.verifiedStay || false,
    date: "",
  }));
}

// The current user's own reviews, for their Dashboard "Reviews" tab.
export async function getMyReviews(email) {
  const { data } = await api.get(`/reviews/user/${encodeURIComponent(email)}`);
  return data.map((r) => ({
    id: r.id,
    hotelId: r.hotel?.id,
    hotelName: r.hotel?.hotelName || "Hotel",
    rating: r.rating,
    comment: r.comment,
    likeCount: r.likeCount || 0,
    verifiedStay: r.verifiedStay || false,
  }));
}

// Used on the Home page's "Guest Stories" section — the highest-rated
// reviews across all hotels, straight from the real backend (no mock data).
export async function getTopReviews(limit = 3) {
  const { data } = await api.get("/reviews");
  return data
    .filter((r) => !r.reported && r.comment)
    .sort((a, b) => (b.rating || 0) - (a.rating || 0))
    .slice(0, limit)
    .map((r) => ({
      id: r.id,
      userName: r.user?.fullName || "Guest",
      rating: r.rating,
      comment: r.comment,
    }));
}

export async function addReview(hotelId, { rating, comment }, currentUserId) {
  const { data } = await api.post("/reviews", {
    rating,
    comment,
    hotel: { id: hotelId },
    user: { id: currentUserId },
  });
  return {
    id: data.id, hotelId, userName: data.user?.fullName, rating: data.rating, comment: data.comment,
    likeCount: 0, reported: false, verifiedStay: false, date: "",
  };
}

export async function likeReview(reviewId) {
  const { data } = await api.post(`/reviews/${reviewId}/like`);
  return data;
}

export async function reportReview(reviewId) {
  const { data } = await api.post(`/reviews/${reviewId}/report`);
  return data;
}

// ADMIN: every review across every hotel, with hotel/user names attached
// for a moderation table.
export async function getAllReviewsAdmin() {
  const { data } = await api.get("/reviews");
  return data.map((r) => ({
    id: r.id,
    hotelId: r.hotel?.id,
    hotelName: r.hotel?.hotelName || "Unknown Hotel",
    userName: r.user?.fullName || "Guest",
    userEmail: r.user?.email || "",
    rating: r.rating,
    comment: r.comment,
    likeCount: r.likeCount || 0,
    reported: r.reported || false,
    verifiedStay: r.verifiedStay || false,
  }));
}

// ADMIN: only reviews flagged by users as inappropriate.
export async function getReportedReviewsAdmin() {
  const { data } = await api.get("/reviews/reported");
  return data.map((r) => ({
    id: r.id,
    hotelName: r.hotel?.hotelName || "Unknown Hotel",
    userName: r.user?.fullName || "Guest",
    rating: r.rating,
    comment: r.comment,
  }));
}

export async function deleteReviewAdmin(id) {
  await api.delete(`/reviews/${id}`);
  return { success: true };
}
