import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import {
  FaMapMarkerAlt, FaHeart, FaRegHeart, FaCheckCircle, FaWifi, FaSwimmingPool,
  FaSpa, FaDumbbell, FaParking, FaUtensils, FaGlassMartiniAlt, FaConciergeBell,
  FaPaw, FaShuttleVan, FaWater, FaSnowflake, FaBed, FaThumbsUp, FaFlag, FaCheckDouble,
} from "react-icons/fa";
import Layout from "../layouts/Layout";
import StarRating from "../components/StarRating";
import { getHotelById } from "../services/hotelService";
import { getReviewsForHotel, addReview, likeReview, reportReview } from "../services/reviewService";
import { getRoomTypesForHotel } from "../services/roomTypeService";
import { getWishlist, toggleWishlist } from "../services/wishlistService";
import { handleImageError } from "../utils/imageFallback";
import { useAuth } from "../context/AuthContext";
import HotelLocationMap from "../components/HotelLocationMap";
import { recordView } from "../services/recentlyViewedService";

const amenityIcons = {
  "Free WiFi": FaWifi, "Swimming Pool": FaSwimmingPool, "Spa": FaSpa, "Gym": FaDumbbell,
  "Free Parking": FaParking, "Restaurant": FaUtensils, "Bar": FaGlassMartiniAlt,
  "Room Service": FaConciergeBell, "Pet Friendly": FaPaw, "Airport Shuttle": FaShuttleVan,
  "Sea View": FaWater, "Air Conditioning": FaSnowflake,
};

export default function HotelDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [hotel, setHotel] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [activeImg, setActiveImg] = useState(0);
  const [wishlisted, setWishlisted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: "" });

  useEffect(() => {
    setLoading(true);
    Promise.all([
      getHotelById(id),
      getReviewsForHotel(id),
      user ? getWishlist() : Promise.resolve([]),
      getRoomTypesForHotel(id).catch(() => []),
    ])
      .then(([h, r, wl, rt]) => {
        setHotel(h);
        setReviews(r);
        setWishlisted(wl.includes(h.id));
        setRoomTypes(rt);
        setActiveImg(0);
        recordView(h.id);
      })
      .catch(() => toast.error("Hotel not found"))
      .finally(() => setLoading(false));
  }, [id, user]);

  const handleWishlist = async () => {
    if (!user) {
      toast.error("Please login to use wishlist");
      return navigate("/login");
    }
    try {
      const updated = await toggleWishlist(hotel.id, wishlisted);
      setWishlisted(updated.includes(hotel.id));
      toast.success(updated.includes(hotel.id) ? "Added to wishlist" : "Removed from wishlist");
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't update wishlist");
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.error("Please login to leave a review");
      return navigate("/login");
    }
    if (!reviewForm.comment.trim()) return toast.error("Write a short comment first");
    try {
      const review = await addReview(hotel.id, reviewForm, user.id);
      setReviews([{ ...review, userName: user.fullName }, ...reviews]);
      setReviewForm({ rating: 5, comment: "" });
      toast.success("Review posted");
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't post review");
    }
  };

  const handleBookNow = (roomTypeId) => {
    if (!user) {
      toast.error("Please login to book");
      return navigate("/login");
    }
    navigate(`/booking/${hotel.id}${roomTypeId ? `?roomTypeId=${roomTypeId}` : ""}`);
  };

  const handleLikeReview = async (reviewId) => {
    if (!user) return toast.error("Please login to like a review");
    try {
      const updated = await likeReview(reviewId);
      setReviews((rs) => rs.map((r) => (r.id === reviewId ? { ...r, likeCount: updated.likeCount } : r)));
    } catch {
      toast.error("Couldn't like this review");
    }
  };

  const handleReportReview = async (reviewId) => {
    if (!user) return toast.error("Please login to report a review");
    try {
      await reportReview(reviewId);
      toast.success("Review reported to admin");
      setReviews((rs) => rs.map((r) => (r.id === reviewId ? { ...r, reported: true } : r)));
    } catch {
      toast.error("Couldn't report this review");
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="max-w-7xl mx-auto px-6 py-24 text-center text-gray-400">Loading hotel...</div>
      </Layout>
    );
  }

  if (!hotel) {
    return (
      <Layout>
        <div className="max-w-7xl mx-auto px-6 py-24 text-center">
          <p className="text-gray-300 text-lg">Hotel not found.</p>
          <Link to="/hotels" className="text-amber-400 hover:underline mt-3 inline-block">Back to Hotels</Link>
        </div>
      </Layout>
    );
  }

  const avgRating = reviews.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : (hotel.rating || 0).toFixed(1);

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-6 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-4">
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="lg:col-span-2 rounded-3xl overflow-hidden h-[420px]"
          >
            <img src={hotel.gallery?.[activeImg] || hotel.imageUrl} alt={hotel.hotelName} onError={handleImageError} className="w-full h-full object-cover" />
          </motion.div>

          <div className="grid grid-cols-3 lg:grid-cols-1 gap-3">
            {(hotel.gallery?.length ? hotel.gallery : [hotel.imageUrl]).map((img, i) => (
              <button
                key={i}
                onClick={() => setActiveImg(i)}
                className={`rounded-2xl overflow-hidden h-[130px] border-2 transition ${
                  activeImg === i ? "border-amber-400" : "border-transparent opacity-70 hover:opacity-100"
                }`}
              >
                <img src={img} alt="" onError={handleImageError} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 mt-8">
          <div className="lg:col-span-2">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-4xl font-bold text-white">{hotel.hotelName}</h1>
                <p className="flex items-center gap-2 text-gray-400 mt-2">
                  <FaMapMarkerAlt className="text-amber-400" /> {hotel.address}
                </p>
                <div className="flex items-center gap-2 mt-3">
                  <StarRating rating={hotel.rating || 0} />
                  <span className="text-gray-300 text-sm">{avgRating} ({reviews.length} reviews)</span>
                </div>
              </div>

              <button
                onClick={handleWishlist}
                className="w-11 h-11 rounded-full bg-white/10 flex items-center justify-center text-amber-400 hover:scale-110 transition shrink-0"
              >
                {wishlisted ? <FaHeart /> : <FaRegHeart />}
              </button>
            </div>

            <p className="text-gray-300 mt-6 leading-relaxed">{hotel.description}</p>

            {hotel.amenities?.length > 0 && (
              <>
                <h3 className="text-white font-semibold text-lg mt-8 mb-4">Amenities</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {hotel.amenities.map((a) => {
                    const Icon = amenityIcons[a] || FaCheckCircle;
                    return (
                      <div key={a} className="flex items-center gap-2 text-gray-300 text-sm">
                        <Icon className="text-amber-400" /> {a}
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            <h3 className="text-white font-semibold text-lg mt-10 mb-4 flex items-center gap-2">
              <FaMapMarkerAlt className="text-amber-400" /> Location &amp; Nearby
            </h3>
            <HotelLocationMap hotel={hotel} />

            {roomTypes.length > 0 && (
              <>
                <h3 className="text-white font-semibold text-lg mt-10 mb-4 flex items-center gap-2">
                  <FaBed className="text-amber-400" /> Room Types
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {roomTypes.map((rt) => (
                    <div key={rt.id} className="rounded-2xl bg-white/5 border border-white/10 overflow-hidden flex flex-col">
                      {rt.images?.[0] && (
                        <img src={rt.images[0]} alt={rt.typeName} onError={handleImageError} className="h-36 w-full object-cover" />
                      )}
                      <div className="p-4 flex-1 flex flex-col">
                        <div className="flex items-center justify-between">
                          <h4 className="text-white font-semibold">{rt.typeName}</h4>
                          <span className="text-amber-400 font-bold text-sm">₹{rt.pricePerNight?.toLocaleString("en-IN")}/night</span>
                        </div>
                        <p className="text-gray-400 text-xs mt-1">Sleeps {rt.capacity} · {rt.totalRooms} room(s) left</p>
                        {rt.amenities?.length > 0 && (
                          <p className="text-gray-400 text-xs mt-2">{rt.amenities.join(" · ")}</p>
                        )}
                        <button
                          onClick={() => handleBookNow(rt.id)}
                          disabled={!rt.available}
                          className="mt-auto pt-4 w-full py-2 rounded-xl bg-white/10 text-amber-300 text-sm font-semibold hover:bg-amber-400 hover:text-black transition disabled:opacity-40"
                        >
                          {rt.available ? "Select Room" : "Unavailable"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            <h3 className="text-white font-semibold text-lg mt-10 mb-4">Guest Reviews</h3>
            <form onSubmit={handleReviewSubmit} className="rounded-2xl bg-white/5 border border-white/10 p-5 mb-6">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-gray-300 text-sm">Your rating:</span>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    type="button"
                    key={n}
                    onClick={() => setReviewForm({ ...reviewForm, rating: n })}
                    className={n <= reviewForm.rating ? "text-amber-400" : "text-gray-600"}
                  >
                    ★
                  </button>
                ))}
              </div>
              <textarea
                value={reviewForm.comment}
                onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                placeholder="Share your experience..."
                rows={3}
                className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400 resize-none"
              />
              <button
                type="submit"
                className="mt-3 px-5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-semibold text-sm hover:scale-105 transition"
              >
                Post Review
              </button>
            </form>

            <div className="space-y-4">
              {reviews.length === 0 && <p className="text-gray-500 text-sm">No reviews yet — be the first!</p>}
              {reviews.map((r) => (
                <div key={r.id} className="rounded-2xl bg-white/5 border border-white/10 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-white font-semibold text-sm flex items-center gap-2">
                      {r.userName}
                      {r.verifiedStay && (
                        <span className="flex items-center gap-1 text-emerald-400 text-[10px] bg-emerald-500/10 px-2 py-0.5 rounded-full">
                          <FaCheckDouble /> Verified Stay
                        </span>
                      )}
                    </span>
                    <StarRating rating={r.rating} />
                  </div>
                  <p className="text-gray-400 text-sm mt-2">{r.comment}</p>
                  <div className="flex items-center gap-4 mt-3">
                    <button
                      onClick={() => handleLikeReview(r.id)}
                      className="flex items-center gap-1 text-xs text-gray-400 hover:text-amber-400 transition"
                    >
                      <FaThumbsUp /> {r.likeCount || 0}
                    </button>
                    <button
                      onClick={() => handleReportReview(r.id)}
                      disabled={r.reported}
                      className="flex items-center gap-1 text-xs text-gray-500 hover:text-red-400 transition disabled:text-red-500/60"
                    >
                      <FaFlag /> {r.reported ? "Reported" : "Report"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="rounded-3xl bg-white/5 border border-white/10 p-6 sticky top-24">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-amber-400">₹{hotel.pricePerNight.toLocaleString("en-IN")}</span>
                <span className="text-gray-400 text-sm">/ night</span>
              </div>

              {!hotel.available && (
                <p className="text-red-400 text-sm mt-2">Currently sold out for selected dates.</p>
              )}

              <button
                onClick={handleBookNow}
                disabled={!hotel.available}
                className="w-full mt-6 py-4 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-bold hover:scale-105 transition disabled:opacity-40 disabled:hover:scale-100"
              >
                {hotel.available ? "Book Now" : "Sold Out"}
              </button>

              <p className="text-gray-500 text-xs text-center mt-3">Free cancellation up to 24 hours before check-in</p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
