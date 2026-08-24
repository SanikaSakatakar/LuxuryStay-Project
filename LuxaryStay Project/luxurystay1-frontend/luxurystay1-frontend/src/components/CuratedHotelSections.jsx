import { useEffect, useState } from "react";
import { FaFire, FaAward, FaGem } from "react-icons/fa";
import { getHotels } from "../services/hotelService";
import HotelCard from "./HotelCard";
import { HotelCardSkeleton } from "./Skeleton";

// Popular / Top Rated / Featured — all derived client-side from the same
// hotel list (no extra backend calls), each with its own sort/filter logic.
function Section({ title, icon: Icon, hotels, loading }) {
  return (
    <section className="py-14 px-6 max-w-7xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <Icon className="text-amber-400 text-xl" />
        <h2 className="text-3xl font-bold text-white">{title}</h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {loading
          ? [1, 2, 3, 4].map((i) => <HotelCardSkeleton key={i} />)
          : hotels.slice(0, 4).map((h, i) => <HotelCard key={h.id} hotel={h} index={i} />)}
      </div>
    </section>
  );
}

export default function CuratedHotelSections() {
  const [all, setAll] = useState(null);

  useEffect(() => {
    getHotels({ pageSize: 999 }).then((res) => setAll(res.data)).catch(() => setAll([]));
  }, []);

  const loading = all === null;
  const hotels = all || [];

  const popular = [...hotels].sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 8);
  const topRated = hotels.filter((h) => (h.rating || 0) >= 4.5);
  const featured = hotels.filter((h) => (h.discountPercent || 0) > 0).sort((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0));

  return (
    <>
      <Section title="Popular Hotels" icon={FaFire} hotels={popular} loading={loading} />
      <Section title="Top Rated Hotels" icon={FaAward} hotels={topRated} loading={loading} />
      <Section title="Featured Deals" icon={FaGem} hotels={featured} loading={loading} />
    </>
  );
}
