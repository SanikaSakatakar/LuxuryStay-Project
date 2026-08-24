import { useState, useEffect } from "react";
import { useLocation, useNavigate, Navigate } from "react-router-dom";
import { FaCreditCard, FaLock, FaMoneyBillWave, FaTags, FaCheckCircle, FaShieldAlt } from "react-icons/fa";
import toast from "react-hot-toast";
import Layout from "../layouts/Layout";
import { createBooking, updateBookingStatus } from "../services/bookingService";
import { recordPayment, payWithRazorpay, getRazorpayStatus } from "../services/paymentService";
import { applyCoupon } from "../services/couponService";
import { useAuth } from "../context/AuthContext";
import { handleImageError } from "../utils/imageFallback";

export default function Payment() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [method, setMethod] = useState("card");
  const [card, setCard] = useState({ number: "", name: "", expiry: "", cvv: "" });
  const [processing, setProcessing] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [couponApplied, setCouponApplied] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [razorpayLive, setRazorpayLive] = useState(false);

  useEffect(() => {
    getRazorpayStatus().then(setRazorpayLive);
  }, []);

  if (!state) return <Navigate to="/hotels" replace />;

  const finalTotal = couponApplied ? couponApplied.finalAmount : state.totalPrice;

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    try {
      const result = await applyCoupon(couponCode.trim(), state.totalPrice);
      if (result.valid) {
        setCouponApplied({ ...result, code: couponCode.trim() });
        toast.success(`Coupon applied — saved ₹${Math.round(result.discountAmount).toLocaleString("en-IN")}`);
      } else {
        setCouponApplied(null);
        toast.error(result.message || "Coupon not valid");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't apply coupon");
    } finally {
      setCouponLoading(false);
    }
  };

  const handlePay = async (e) => {
    e.preventDefault();
    setProcessing(true);

    try {
      // 1. Create the booking as PENDING first (booking must exist before a
      //    payment can reference it, same as a real gateway flow).
      const booking = await createBooking({
        hotelId: state.hotelId,
        roomTypeId: state.roomTypeId || null,
        userId: user.id,
        checkInDate: state.checkInDate,
        checkOutDate: state.checkOutDate,
        totalPrice: finalTotal,
        discountAmount: couponApplied ? couponApplied.discountAmount : 0,
        couponCode: couponApplied ? couponApplied.code : null,
        guests: state.guests,
        numberOfRooms: state.numberOfRooms || 1,
      });

      let result;

      if (razorpayLive) {
        // 2a. Real Razorpay Checkout — opens the modal, verifies signature
        //     server-side once the user pays.
        const rz = await payWithRazorpay({ bookingId: booking.id, amount: finalTotal, user });
        if (!rz.success) {
          await updateBookingStatus(booking, "CANCELLED");
          setProcessing(false);
          navigate("/payment/failed", { state: { ...state, totalPrice: finalTotal, message: rz.message } });
          return;
        }
        result = await recordPayment({ bookingId: booking.id, amount: finalTotal, razorpay: rz });
      } else {
        // 2b. Razorpay keys not set on the server yet — simulated test-mode
        //     charge so the flow is still fully demoable end-to-end.
        result = await recordPayment({ bookingId: booking.id, amount: finalTotal, method, cardNumber: card.number });
      }

      if (!result.success) {
        await updateBookingStatus(booking, "CANCELLED");
        setProcessing(false);
        navigate("/payment/failed", { state: { ...state, totalPrice: finalTotal, message: result.message } });
        return;
      }

      // 3. Confirm the booking now that payment succeeded.
      const confirmed = await updateBookingStatus(booking, "CONFIRMED");

      setProcessing(false);
      toast.success("Booking confirmed!");
      navigate("/payment/success", { state: { ...state, totalPrice: finalTotal, booking: confirmed, transactionId: result.transactionId } });
    } catch (err) {
      setProcessing(false);
      toast.error(err.response?.data?.message || "Something went wrong. Please try again.");
    }
  };

  return (
    <Layout>
      <div className="max-w-5xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-3 gap-10">
        <form onSubmit={handlePay} className="lg:col-span-2 rounded-3xl bg-white/5 border border-white/10 p-8">
          <h1 className="text-3xl font-bold text-white mb-1">Payment</h1>
          <p className="text-gray-400 mb-8 flex items-center gap-2 text-sm"><FaLock className="text-amber-400" /> Secured, simulated checkout — no real charge is made</p>

          <div className="flex gap-3 mb-6">
            <button type="button" onClick={() => setMethod("card")}
              className={`flex-1 py-3 rounded-xl border flex items-center justify-center gap-2 font-semibold transition ${method === "card" ? "bg-amber-400 text-black border-amber-400" : "bg-white/10 text-gray-300 border-white/10"}`}>
              <FaCreditCard /> Card
            </button>
            <button type="button" onClick={() => setMethod("upi")}
              className={`flex-1 py-3 rounded-xl border flex items-center justify-center gap-2 font-semibold transition ${method === "upi" ? "bg-amber-400 text-black border-amber-400" : "bg-white/10 text-gray-300 border-white/10"}`}>
              <FaMoneyBillWave /> UPI
            </button>
          </div>

          {method === "card" ? (
            <div className="space-y-4">
              <div>
                <label className="text-sm text-gray-300 block mb-2">Card Number</label>
                <input required placeholder="4242 4242 4242 4242" value={card.number}
                  onChange={(e) => setCard({ ...card, number: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400" />
              </div>
              <div>
                <label className="text-sm text-gray-300 block mb-2">Cardholder Name</label>
                <input required placeholder="As on card" value={card.name}
                  onChange={(e) => setCard({ ...card, name: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-gray-300 block mb-2">Expiry</label>
                  <input required placeholder="MM/YY" value={card.expiry}
                    onChange={(e) => setCard({ ...card, expiry: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400" />
                </div>
                <div>
                  <label className="text-sm text-gray-300 block mb-2">CVV</label>
                  <input required type="password" maxLength={3} placeholder="•••" value={card.cvv}
                    onChange={(e) => setCard({ ...card, cvv: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400" />
                </div>
              </div>
              <p className="text-gray-500 text-xs">Tip: any card number ending in 0000 simulates a declined payment.</p>
            </div>
          ) : (
            <div>
              <label className="text-sm text-gray-300 block mb-2">UPI ID</label>
              <input required placeholder="yourname@upi"
                className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400" />
            </div>
          )}

          <button type="submit" disabled={processing}
            className="w-full mt-8 py-4 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-bold hover:scale-105 transition disabled:opacity-50">
            {processing ? "Processing..." : `Pay ₹${finalTotal.toLocaleString("en-IN")}`}
          </button>
        </form>

        <div className="rounded-3xl bg-white/5 border border-white/10 p-6 h-fit">
          <img src={state.hotelImage} alt={state.hotelName} onError={handleImageError} className="rounded-2xl h-40 w-full object-cover mb-4" />
          <h3 className="text-white font-bold text-lg">{state.hotelName}</h3>
          <div className="text-sm text-gray-300 mt-3 space-y-1">
            <p>Check-In: {state.checkInDate}</p>
            <p>Check-Out: {state.checkOutDate}</p>
            <p>Guests: {state.guests}</p>
            {state.roomTypeName && <p>Room: {state.roomTypeName}</p>}
          </div>

          <div className="mt-5 pt-4 border-t border-white/10">
            <label className="text-sm text-gray-300 flex items-center gap-2 mb-2"><FaTags className="text-amber-400" /> Coupon Code</label>
            <div className="flex gap-2">
              <input
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="e.g. FLAT500"
                disabled={!!couponApplied}
                className="flex-1 px-3 py-2 rounded-xl bg-white/10 border border-white/10 text-white text-sm placeholder-gray-500 outline-none focus:border-amber-400 disabled:opacity-50"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                disabled={couponLoading || !!couponApplied}
                className="px-4 py-2 rounded-xl bg-white/10 text-amber-300 text-sm font-semibold hover:bg-amber-400 hover:text-black transition disabled:opacity-50"
              >
                {couponApplied ? <FaCheckCircle /> : couponLoading ? "..." : "Apply"}
              </button>
            </div>
          </div>

          <div className="space-y-2 text-sm text-gray-300 border-t border-white/10 mt-4 pt-4">
            <div className="flex justify-between"><span>Subtotal</span><span>₹{state.totalPrice.toLocaleString("en-IN")}</span></div>
            {couponApplied && (
              <div className="flex justify-between text-emerald-400">
                <span>Coupon ({couponApplied.code})</span>
                <span>-₹{Math.round(couponApplied.discountAmount).toLocaleString("en-IN")}</span>
              </div>
            )}
          </div>

          <div className="flex justify-between text-white font-bold text-lg border-t border-white/10 mt-4 pt-4">
            <span>Total</span><span className="text-amber-400">₹{finalTotal.toLocaleString("en-IN")}</span>
          </div>
        </div>
      </div>
    </Layout>
  );
}
