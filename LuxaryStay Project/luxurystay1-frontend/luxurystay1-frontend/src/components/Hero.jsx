import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { FaSearch, FaMapMarkerAlt } from "react-icons/fa";

export default function Hero() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/hotels${query ? `?search=${encodeURIComponent(query)}` : ""}`);
  };

  return (
    <section
      className="relative min-h-[85vh] bg-cover bg-center flex items-center justify-center"
      style={{ backgroundImage: "url('https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1600')" }}
    >
      <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/60 to-[#0a0e17]" />

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="relative z-10 text-center px-6 max-w-3xl"
      >
        <span className="uppercase tracking-[0.3em] text-amber-400 text-xs font-semibold">
          India's Finest Stays
        </span>

        <h1 className="text-5xl md:text-7xl font-bold text-white mt-4 leading-tight">
          Find Your <span className="text-amber-400">Dream</span> Luxury Hotel
        </h1>

        <p className="text-gray-300 text-lg mt-5">
          Handpicked five-star properties across India — book in minutes, stay like royalty.
        </p>

        <form
          onSubmit={handleSearch}
          className="mt-10 backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl p-3 flex items-center gap-2 max-w-xl mx-auto"
        >
          <FaMapMarkerAlt className="text-amber-400 ml-3" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by hotel or city..."
            className="flex-1 bg-transparent outline-none text-white placeholder-gray-400 py-2"
          />
          <button
            type="submit"
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-bold flex items-center gap-2 hover:scale-105 transition"
          >
            <FaSearch /> Search
          </button>
        </form>
      </motion.div>
    </section>
  );
}
