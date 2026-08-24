import { motion } from "framer-motion";
import { FaCrown, FaGem, FaGlobeAsia, FaUsers } from "react-icons/fa";
import Layout from "../layouts/Layout";

const stats = [
  { icon: FaGlobeAsia, value: "50+", label: "Cities Covered" },
  { icon: FaGem, value: "300+", label: "Curated Hotels" },
  { icon: FaUsers, value: "25k+", label: "Happy Guests" },
];

export default function About() {
  return (
    <Layout>
      <section
        className="relative h-[45vh] bg-cover bg-center flex items-center justify-center"
        style={{ backgroundImage: "url('https://images.unsplash.com/photo-1582719508461-905c673771fd?w=1600')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 to-[#0a0e17]" />
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative z-10 text-center">
          <FaCrown className="text-amber-400 text-4xl mx-auto mb-4" />
          <h1 className="text-5xl font-bold text-white">About LuxuryStay</h1>
        </motion.div>
      </section>

      <section className="max-w-4xl mx-auto px-6 py-16 text-center">
        <p className="text-gray-300 text-lg leading-relaxed">
          LuxuryStay started with a simple idea — booking a great hotel shouldn't mean wading through
          hundreds of listicles and fake reviews. We personally vet every property on the platform,
          from heritage havelis in Jaipur to backwater retreats in Kerala, so every stay you book here
          meets a five-star bar.
        </p>
      </section>

      <section className="max-w-5xl mx-auto px-6 pb-20 grid grid-cols-1 sm:grid-cols-3 gap-8">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl bg-white/5 border border-white/10 p-8 text-center">
            <s.icon className="text-amber-400 text-3xl mx-auto mb-3" />
            <p className="text-3xl font-bold text-white">{s.value}</p>
            <p className="text-gray-400 text-sm mt-1">{s.label}</p>
          </div>
        ))}
      </section>
    </Layout>
  );
}
