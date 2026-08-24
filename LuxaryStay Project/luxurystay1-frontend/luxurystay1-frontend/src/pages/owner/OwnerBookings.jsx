import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FaCheck, FaTimes } from "react-icons/fa";
import OwnerLayout from "../../layouts/OwnerLayout";
import { getMyHotelBookings, acceptBooking, rejectBooking } from "../../services/ownerService";

const statusColor = {
  CONFIRMED: "bg-emerald-500/20 text-emerald-400",
  MODIFIED: "bg-blue-500/20 text-blue-400",
  PENDING: "bg-amber-500/20 text-amber-400",
  CANCELLED: "bg-red-500/20 text-red-400",
};

export default function OwnerBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      setBookings(await getMyHotelBookings());
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't load bookings");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const handleAccept = async (id) => {
    try { await acceptBooking(id); toast.success("Booking accepted"); load(); }
    catch (err) { toast.error(err.response?.data?.message || "Couldn't accept booking"); }
  };

  const handleReject = async (id) => {
    if (!confirm("Reject this booking? The guest will be notified and refunded if paid.")) return;
    try { await rejectBooking(id); toast.success("Booking rejected"); load(); }
    catch (err) { toast.error(err.response?.data?.message || "Couldn't reject booking"); }
  };

  return (
    <OwnerLayout>
      <h1 className="text-3xl font-bold text-white mb-8">Bookings On My Hotels</h1>

      {loading ? (
        <p className="text-gray-400">Loading...</p>
      ) : bookings.length === 0 ? (
        <p className="text-gray-400">No bookings yet.</p>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => (
            <div key={b.id} className="rounded-2xl bg-white/5 border border-white/10 p-5 flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 flex-wrap">
                  <h3 className="text-white font-semibold">{b.hotel?.hotelName}</h3>
                  <span className={`text-xs px-2 py-1 rounded-full ${statusColor[b.bookingStatus] || "bg-white/10 text-gray-300"}`}>{b.bookingStatus}</span>
                  <span className={`text-xs px-2 py-1 rounded-full ${b.ownerStatus === "PENDING" ? "bg-amber-500/20 text-amber-400" : b.ownerStatus === "REJECTED" ? "bg-red-500/20 text-red-400" : "bg-white/10 text-gray-300"}`}>
                    Owner: {b.ownerStatus}
                  </span>
                </div>
                <p className="text-gray-400 text-sm mt-1">{b.user?.fullName} · {b.checkInDate} → {b.checkOutDate} · {b.guests} guest(s)</p>
                <p className="text-amber-400 font-semibold mt-1">₹{b.totalPrice?.toLocaleString("en-IN")}</p>
              </div>
              {b.ownerStatus === "PENDING" && b.bookingStatus !== "CANCELLED" && (
                <div className="flex gap-2">
                  <button onClick={() => handleAccept(b.id)} className="px-4 py-2 rounded-xl bg-emerald-500/10 text-emerald-400 text-sm font-semibold hover:bg-emerald-500/20 transition flex items-center gap-2">
                    <FaCheck /> Accept
                  </button>
                  <button onClick={() => handleReject(b.id)} className="px-4 py-2 rounded-xl bg-red-500/10 text-red-400 text-sm font-semibold hover:bg-red-500/20 transition flex items-center gap-2">
                    <FaTimes /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </OwnerLayout>
  );
}
