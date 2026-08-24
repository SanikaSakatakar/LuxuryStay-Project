import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { FaShieldAlt, FaTags, FaHeadset, FaHotel, FaQuoteLeft } from "react-icons/fa";
import Layout from "../layouts/Layout";
import Hero from "../components/Hero";
import FeaturedHotels from "../components/FeaturedHotels";
import RecommendedHotels from "../components/RecommendedHotels";
import CuratedHotelSections from "../components/CuratedHotelSections";
import RecentlyViewed from "../components/RecentlyViewed";
import StarRating from "../components/StarRating";
import { getTopReviews } from "../services/reviewService";

const perks = [
  { icon: FaShieldAlt, title: "Verified Properties", desc: "Every hotel is inspected and rated before it's listed." },
  { icon: FaTags, title: "Best Price Promise", desc: "Transparent pricing, no hidden fees at checkout." },
  { icon: FaHeadset, title: "24/7 Support", desc: "Real humans, always reachable for booking help." },
  { icon: FaHotel, title: "Curated Stays", desc: "From heritage havelis to beachfront villas." },
];

export default function Home() {
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    let mounted = true;
    getTopReviews(3)
      .then((data) => { if (mounted) setReviews(data); })
      // Guest-stories is a nice-to-have on the homepage — if it fails to
      // load (network hiccup, backend down) we just skip the section
      // instead of crashing the rest of the homepage.
      .catch(() => { if (mounted) setReviews([]); });
    return () => { mounted = false; };
  }, []);

  return (
    <Layout>
      <Hero />
      <FeaturedHotels />
      <RecommendedHotels />
      <RecentlyViewed />
      <CuratedHotelSections />

      <section className="py-20 px-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {perks.map((p, i) => (
            <motion.div
              key={p.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="rounded-2xl bg-white/5 border border-white/10 p-6 text-center hover:border-amber-400/40 transition"
            >
              <p.icon className="text-amber-400 text-3xl mx-auto mb-4" />
              <h3 className="text-white font-semibold text-lg">{p.title}</h3>
              <p className="text-gray-400 text-sm mt-2">{p.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {reviews.length > 0 && (
        <section className="py-20 px-6 bg-white/[0.03] border-y border-white/10">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-12">
              <span className="uppercase tracking-[0.3em] text-amber-400 text-xs font-semibold">Guest Stories</span>
              <h2 className="text-4xl font-bold text-white mt-3">What Our Guests Say</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {reviews.map((r, i) => (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="rounded-2xl bg-white/5 border border-white/10 p-6"
                >
                  <FaQuoteLeft className="text-amber-400 text-xl mb-3" />
                  <p className="text-gray-300 text-sm italic">"{r.comment}"</p>
                  <div className="flex items-center justify-between mt-5">
                    <span className="text-white font-semibold text-sm">{r.userName}</span>
                    <StarRating rating={r.rating} />
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="py-24 px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="text-4xl font-bold text-white">Ready for your next escape?</h2>
          <p className="text-gray-400 mt-3">Browse curated stays and book in minutes.</p>
          <Link
            to="/hotels"
            className="inline-block mt-8 px-8 py-4 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-bold hover:scale-105 transition"
          >
            Explore Hotels
          </Link>
        </motion.div>
      </section>
    </Layout>
  );
}
