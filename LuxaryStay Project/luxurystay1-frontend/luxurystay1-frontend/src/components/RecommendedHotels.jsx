import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { FaMagic } from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import { getRecommendedHotels } from "../services/hotelService";
import HotelCard from "./HotelCard";
import { HotelCardSkeleton } from "./Skeleton";

// AI-lite recommendation strip — rule-based scoring on the backend using the
// signed-in user's booking history, wishlist, inferred budget and rating
// preference. Hidden entirely for guests (no history to reason about yet).
export default function RecommendedHotels() {
  const { user } = useAuth();
  const [hotels, setHotels] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!user?.email) return;
    getRecommendedHotels(user.email, 6)
      .then(setHotels)
      .catch(() => setError(true));
  }, [user?.email]);

  if (!user?.email || error) return null;

  return (
    <section className="py-16 px-6 max-w-7xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <FaMagic className="text-amber-400 text-xl" />
        <div>
          <span className="uppercase tracking-[0.3em] text-amber-400 text-xs font-semibold">AI Picks</span>
          <h2 className="text-3xl font-bold text-white mt-1">Recommended For You</h2>
        </div>
      </div>

      {!hotels ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => <HotelCardSkeleton key={i} />)}
        </div>
      ) : hotels.length === 0 ? (
        <p className="text-gray-400 text-sm">Book or wishlist a hotel to get personalised picks here.</p>
      ) : (
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          {hotels.map((h, i) => (
            <HotelCard key={h.id} hotel={h} index={i} />
          ))}
        </motion.div>
      )}
    </section>
  );
}
