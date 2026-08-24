import { useEffect, useState, useCallback } from "react";
import { useSearchParams, Link } from "react-router-dom";
import toast from "react-hot-toast";
import { FaSearch, FaFilter, FaTimes } from "react-icons/fa";
import Layout from "../layouts/Layout";
import HotelCard from "../components/HotelCard";
import { HotelCardSkeleton } from "../components/Skeleton";
import Pagination from "../components/Pagination";
import { getHotels, getCities } from "../services/hotelService";
import { getWishlist, toggleWishlist } from "../services/wishlistService";
import { useAuth } from "../context/AuthContext";

export default function Hotels() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [hotels, setHotels] = useState([]);
  const [cities, setCities] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [city, setCity] = useState("");
  const [maxPrice, setMaxPrice] = useState(20000);
  const [minRating, setMinRating] = useState(0);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [amenity, setAmenity] = useState("");
  const [category, setCategory] = useState("");
  const [sortBy, setSortBy] = useState("");
  const [page, setPage] = useState(1);
  const [compareIds, setCompareIds] = useState([]);

  const handleToggleCompare = (id) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) {
        toast.error("You can compare up to 3 hotels at a time");
        return prev;
      }
      return [...prev, id];
    });
  };

  const amenityOptions = ["Free WiFi", "Swimming Pool", "Spa", "Gym", "Free Parking", "Restaurant", "Sea View", "Pet Friendly"];
  const categoryOptions = ["BUDGET", "LUXURY", "RESORT", "VILLA", "BEACH", "FAMILY", "BUSINESS"];

  useEffect(() => {
    getCities()
      .then(setCities)
      .catch((err) => {
        // Don't silently hide this — an empty dropdown with visible hotels
        // on screen is exactly the "the city filter is broken" bug report;
        // logging the real error means it's diagnosable instead of just
        // quietly failing.
        console.error("Couldn't load city list:", err);
        setCities([]);
      });
  }, []);

  const fetchHotels = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getHotels({ search, city, maxPrice, minRating, availableOnly, amenity, category, sortBy, page, pageSize: 6 });
      setHotels(res.data);
      setTotalPages(res.totalPages);
      if (user) setWishlist(await getWishlist());
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't load hotels — is the backend running?");
      setHotels([]);
    } finally {
      setLoading(false);
    }
  }, [search, city, maxPrice, minRating, availableOnly, amenity, category, sortBy, page, user]);

  useEffect(() => {
    fetchHotels();
  }, [fetchHotels]);

  // Belt-and-braces: if the dedicated /hotels city lookup above ever comes
  // back short (stale cache, a hotel added after that call ran, etc.), still
  // surface every city actually visible in the current results rather than
  // leaving the dropdown out of sync with what's on screen.
  useEffect(() => {
    if (!hotels.length) return;
    setCities((prev) => {
      const fromHotels = hotels.map((h) => (h.city || "").trim()).filter(Boolean);
      return [...new Set([...prev, ...fromHotels])].sort();
    });
  }, [hotels]);

  useEffect(() => {
    setPage(1);
  }, [search, city, maxPrice, minRating, availableOnly, amenity, category, sortBy]);

  const handleToggle = async (id) => {
    const updated = await toggleWishlist(id, wishlist.includes(id));
    setWishlist(updated);
  };

  const clearFilters = () => {
    setSearch("");
    setCity("");
    setMaxPrice(20000);
    setMinRating(0);
    setAvailableOnly(false);
    setAmenity("");
    setCategory("");
    setSortBy("");
    setSearchParams({});
  };

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="text-center mb-10">
          <span className="uppercase tracking-[0.3em] text-amber-400 text-xs font-semibold">Browse</span>
          <h1 className="text-4xl font-bold text-white mt-3">All Hotels</h1>
        </div>

        <div className="flex flex-col md:flex-row gap-3 mb-6">
          <div className="flex-1 relative">
            <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by hotel name or city..."
              className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400 transition"
            />
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className="px-5 py-3 rounded-xl bg-white/10 text-white flex items-center gap-2 hover:bg-white/20 transition md:hidden"
          >
            <FaFilter /> Filters
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-4 py-3 rounded-xl bg-slate-900 border border-white/10 text-white outline-none focus:border-amber-400"
          >
            <option className="bg-slate-900 text-white" value="">Sort: Recommended</option>
            <option className="bg-slate-900 text-white" value="price_low">Price: Low to High</option>
            <option className="bg-slate-900 text-white" value="price_high">Price: High to Low</option>
            <option className="bg-slate-900 text-white" value="rating">Top Rated</option>
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <aside className={`${showFilters ? "block" : "hidden"} md:block md:col-span-1 h-fit rounded-2xl bg-white/5 border border-white/10 p-6 space-y-6 sticky top-24`}>
            <div className="flex items-center justify-between">
              <h3 className="text-white font-semibold">Filters</h3>
              <button onClick={clearFilters} className="text-xs text-amber-400 hover:underline flex items-center gap-1">
                <FaTimes /> Clear
              </button>
            </div>

            <div>
              <label className="text-sm text-gray-300 block mb-2">City</label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/10 text-white outline-none focus:border-amber-400"
              >
                <option className="bg-slate-900 text-white" value="">All Cities</option>
                {cities.map((c) => (
                  <option key={c} value={c} className="bg-slate-900 text-white">{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm text-gray-300 block mb-2">
                Max Price: ₹{maxPrice.toLocaleString("en-IN")}
              </label>
              <input
                type="range"
                min="3000"
                max="20000"
                step="500"
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-amber-400"
              />
            </div>

            <div>
              <label className="text-sm text-gray-300 block mb-2">Minimum Rating</label>
              <div className="flex gap-2">
                {[0, 3, 4, 4.5].map((r) => (
                  <button
                    key={r}
                    onClick={() => setMinRating(r)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      minRating === r ? "bg-amber-400 text-black" : "bg-white/10 text-gray-300 hover:bg-white/20"
                    }`}
                  >
                    {r === 0 ? "Any" : `${r}+`}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm text-gray-300 block mb-2">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/10 text-white outline-none focus:border-amber-400"
              >
                <option className="bg-slate-900 text-white" value="">Any Category</option>
                {categoryOptions.map((c) => (
                  <option key={c} value={c} className="bg-slate-900 text-white">{c.charAt(0) + c.slice(1).toLowerCase()}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm text-gray-300 block mb-2">Amenity</label>
              <select
                value={amenity}
                onChange={(e) => setAmenity(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/10 text-white outline-none focus:border-amber-400"
              >
                <option className="bg-slate-900 text-white" value="">Any Amenity</option>
                {amenityOptions.map((a) => (
                  <option key={a} value={a} className="bg-slate-900 text-white">{a}</option>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-2 text-sm text-gray-300">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(e) => setAvailableOnly(e.target.checked)}
                className="accent-amber-400 w-4 h-4"
              />
              Available only
            </label>
          </aside>

          <div className="md:col-span-3">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-8">
                {Array.from({ length: 6 }).map((_, i) => <HotelCardSkeleton key={i} />)}
              </div>
            ) : hotels.length === 0 ? (
              <div className="text-center py-20">
                <p className="text-gray-400 text-lg">No hotels match your filters.</p>
                <button onClick={clearFilters} className="mt-4 text-amber-400 hover:underline">Clear filters</button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-8">
                  {hotels.map((hotel, i) => (
                    <HotelCard
                      key={hotel.id}
                      hotel={hotel}
                      index={i}
                      wishlisted={wishlist.includes(hotel.id)}
                      onToggleWishlist={user ? handleToggle : undefined}
                      compareSelected={compareIds.includes(hotel.id)}
                      onToggleCompare={handleToggleCompare}
                    />
                  ))}
                </div>
                <Pagination page={page} totalPages={totalPages} onChange={setPage} />
              </>
            )}
          </div>
        </div>

        {compareIds.length > 0 && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#0f1420] border border-white/10 rounded-2xl shadow-2xl px-6 py-4 flex items-center gap-4">
            <span className="text-white text-sm">{compareIds.length} hotel{compareIds.length > 1 ? "s" : ""} selected</span>
            <Link
              to={compareIds.length >= 2 ? `/compare?ids=${compareIds.join(",")}` : "#"}
              onClick={(e) => compareIds.length < 2 && e.preventDefault()}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
                compareIds.length >= 2 ? "bg-amber-400 text-black hover:scale-105" : "bg-white/10 text-gray-500 cursor-not-allowed"
              }`}
            >
              Compare
            </Link>
            <button onClick={() => setCompareIds([])} className="text-gray-400 hover:text-white text-sm">Clear</button>
          </div>
        )}
      </div>
    </Layout>
  );
}
