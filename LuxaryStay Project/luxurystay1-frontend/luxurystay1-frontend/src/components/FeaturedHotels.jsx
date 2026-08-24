import { useEffect, useState } from "react";
import { getHotels } from "../services/hotelService";
import { getWishlist, toggleWishlist } from "../services/wishlistService";
import { useAuth } from "../context/AuthContext";
import HotelCard from "./HotelCard";
import { HotelCardSkeleton } from "./Skeleton";

export default function FeaturedHotels() {
  const { user } = useAuth();
  const [hotels, setHotels] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const res = await getHotels({ sortBy: "rating", pageSize: 3 });
      setHotels(res.data);
      if (user) setWishlist(await getWishlist());
      setLoading(false);
    })();
  }, [user]);

  const handleToggle = async (id) => {
    const updated = await toggleWishlist(id, wishlist.includes(id));
    setWishlist(updated);
  };

  return (
    <section className="py-20 px-6 max-w-7xl mx-auto">
      <div className="text-center mb-12">
        <span className="uppercase tracking-[0.3em] text-amber-400 text-xs font-semibold">Top Rated</span>
        <h2 className="text-4xl font-bold text-white mt-3">Featured Hotels</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {loading
          ? Array.from({ length: 3 }).map((_, i) => <HotelCardSkeleton key={i} />)
          : hotels.map((hotel, i) => (
              <HotelCard
                key={hotel.id}
                hotel={hotel}
                index={i}
                wishlisted={wishlist.includes(hotel.id)}
                onToggleWishlist={user ? handleToggle : undefined}
              />
            ))}
      </div>
    </section>
  );
}
