import { useEffect, useState } from "react";
import { FaHistory } from "react-icons/fa";
import { getHotelById } from "../services/hotelService";
import { getRecentIds } from "../services/recentlyViewedService";
import HotelCard from "./HotelCard";

export default function RecentlyViewed() {
  const [hotels, setHotels] = useState([]);

  useEffect(() => {
    const ids = getRecentIds();
    if (ids.length === 0) return;
    Promise.all(ids.map((id) => getHotelById(id).catch(() => null)))
      .then((list) => setHotels(list.filter(Boolean)));
  }, []);

  if (hotels.length === 0) return null;

  return (
    <section className="py-16 px-6 max-w-7xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <FaHistory className="text-amber-400 text-xl" />
        <h2 className="text-3xl font-bold text-white">Recently Viewed</h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {hotels.slice(0, 4).map((h, i) => (
          <HotelCard key={h.id} hotel={h} index={i} />
        ))}
      </div>
    </section>
  );
}
