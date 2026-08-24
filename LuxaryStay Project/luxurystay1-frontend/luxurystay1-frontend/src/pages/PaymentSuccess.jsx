import { useLocation, Link, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { FaCheckCircle, FaDownload } from "react-icons/fa";
import Layout from "../layouts/Layout";
import api from "../services/api";

export default function PaymentSuccess() {
  const { state } = useLocation();
  if (!state) return <Navigate to="/hotels" replace />;

  const handleDownloadInvoice = async () => {
    try {
      const res = await api.get(`/bookings/${state.booking.id}/invoice`, { responseType: "blob" });
      const url = URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `LuxuryStay-Invoice-${state.booking.id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Couldn't download invoice — please try again");
    }
  };

  return (
    <Layout>
      <div className="max-w-xl mx-auto px-6 py-24 text-center">
        <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", duration: 0.6 }}>
          <FaCheckCircle className="text-emerald-400 text-7xl mx-auto mb-6" />
        </motion.div>

        <h1 className="text-3xl font-bold text-white">Booking Confirmed!</h1>
        <p className="text-gray-400 mt-2">Your stay at {state.hotelName} is booked.</p>

        <div className="rounded-2xl bg-white/5 border border-white/10 p-6 mt-8 text-left text-sm text-gray-300 space-y-2">
          <div className="flex justify-between"><span>Booking ID</span><span className="text-white">#{state.booking.id}</span></div>
          <div className="flex justify-between"><span>Transaction ID</span><span className="text-white">{state.transactionId}</span></div>
          <div className="flex justify-between"><span>Check-In</span><span className="text-white">{state.checkInDate}</span></div>
          <div className="flex justify-between"><span>Check-Out</span><span className="text-white">{state.checkOutDate}</span></div>
          <div className="flex justify-between font-bold text-base border-t border-white/10 pt-2 mt-2"><span>Total Paid</span><span className="text-amber-400">₹{state.totalPrice.toLocaleString("en-IN")}</span></div>
        </div>

        <div className="flex gap-3 mt-8 justify-center">
          <button onClick={handleDownloadInvoice} className="px-5 py-3 rounded-xl bg-white/10 text-white flex items-center gap-2 hover:bg-white/20 transition">
            <FaDownload /> Invoice
          </button>
          <Link to="/dashboard" className="px-5 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-semibold hover:scale-105 transition">
            Go to Dashboard
          </Link>
        </div>
      </div>
    </Layout>
  );
}
