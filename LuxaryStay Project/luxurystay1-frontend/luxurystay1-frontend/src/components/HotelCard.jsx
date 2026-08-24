import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FaMapMarkerAlt, FaHeart, FaRegHeart } from "react-icons/fa";
import StarRating from "./StarRating";
import { handleImageError } from "../utils/imageFallback";
import { resolveUploadUrl } from "../services/uploadService";

export default function HotelCard({ hotel, wishlisted, onToggleWishlist, index = 0, compareSelected, onToggleCompare }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.06 }}
      className="group rounded-3xl overflow-hidden bg-white/5 border border-white/10 backdrop-blur-xl hover:border-amber-400/40 transition-all duration-300 hover:-translate-y-1 shadow-xl"
    >
      <div className="relative h-56 overflow-hidden">
        <img
          src={resolveUploadUrl(hotel.imageUrl)}
          alt={hotel.hotelName}
          onError={handleImageError}
          className="h-full w-full object-cover group-hover:scale-110 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/0 to-black/0" />

        {onToggleCompare && (
          <label className="absolute top-4 left-4 flex items-center gap-2 bg-black/50 backdrop-blur px-2.5 py-1.5 rounded-full text-xs text-white cursor-pointer">
            <input type="checkbox" checked={!!compareSelected} onChange={() => onToggleCompare(hotel.id)} className="accent-amber-400" />
            Compare
          </label>
        )}

        {onToggleWishlist && (
          <button
            onClick={() => onToggleWishlist(hotel.id)}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/50 backdrop-blur flex items-center justify-center text-amber-400 hover:scale-110 transition"
            aria-label="Toggle wishlist"
          >
            {wishlisted ? <FaHeart /> : <FaRegHeart />}
          </button>
        )}

        {!hotel.available && (
          <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-red-500/90 text-white text-xs font-semibold">
            Sold Out
          </span>
        )}

        <div className="absolute bottom-4 left-4 flex items-center gap-1 text-gray-200 text-sm">
          <FaMapMarkerAlt className="text-amber-400" /> {hotel.city}
        </div>
      </div>

      <div className="p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-white truncate">{hotel.hotelName}</h3>
        </div>

        <div className="flex items-center gap-2 mt-1">
          <StarRating rating={hotel.rating} />
          <span className="text-gray-400 text-sm">{hotel.rating?.toFixed(1)}</span>
        </div>

        <p className="text-gray-400 text-sm mt-2 line-clamp-2">{hotel.description}</p>

        <div className="flex items-center justify-between mt-4">
          <div>
            <span className="text-amber-400 font-bold text-lg">₹{hotel.pricePerNight?.toLocaleString("en-IN")}</span>
            <span className="text-gray-400 text-sm"> / night</span>
          </div>

          <Link
            to={`/hotel/${hotel.id}`}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-semibold text-sm hover:scale-105 transition"
          >
            View Details
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
