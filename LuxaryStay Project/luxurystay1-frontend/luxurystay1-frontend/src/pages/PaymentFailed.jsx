import { useLocation, Link, Navigate, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { FaTimesCircle } from "react-icons/fa";
import Layout from "../layouts/Layout";

export default function PaymentFailed() {
  const { state } = useLocation();
  const navigate = useNavigate();
  if (!state) return <Navigate to="/hotels" replace />;

  return (
    <Layout>
      <div className="max-w-xl mx-auto px-6 py-24 text-center">
        <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", duration: 0.6 }}>
          <FaTimesCircle className="text-red-400 text-7xl mx-auto mb-6" />
        </motion.div>

        <h1 className="text-3xl font-bold text-white">Payment Failed</h1>
        <p className="text-gray-400 mt-2">{state.message || "Something went wrong processing your payment."}</p>
        <p className="text-gray-500 text-sm mt-1">No amount was deducted. Please try again.</p>

        <div className="flex gap-3 mt-8 justify-center">
          <Link to="/hotels" className="px-5 py-3 rounded-xl bg-white/10 text-white hover:bg-white/20 transition">
            Back to Hotels
          </Link>
          <button
            onClick={() => navigate("/payment", { state })}
            className="px-5 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-semibold hover:scale-105 transition"
          >
            Try Again
          </button>
        </div>
      </div>
    </Layout>
  );
}
