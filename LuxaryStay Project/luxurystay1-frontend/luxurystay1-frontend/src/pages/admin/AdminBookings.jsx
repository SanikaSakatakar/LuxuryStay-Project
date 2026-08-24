import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FaSearch, FaCheck, FaTimes, FaEye } from "react-icons/fa";
import AdminLayout from "../../layouts/AdminLayout";
import { getAllBookingsAdmin, approveBooking, rejectBooking } from "../../services/bookingService";

const statusColor = {
  PENDING: "bg-amber-500/20 text-amber-400",
  APPROVED: "bg-emerald-500/20 text-emerald-400",
  REJECTED: "bg-red-500/20 text-red-400",
};

const FILTERS = ["ALL", "PENDING", "APPROVED", "REJECTED"];

export default function AdminBookings() {
  const [bookings, setBookings] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actingId, setActingId] = useState(null);
  const [detailsBooking, setDetailsBooking] = useState(null);

  const load = () => {
    setLoading(true);
    getAllBookingsAdmin()
      .then(setBookings)
      .catch((err) => setError(err.response?.data?.message || "Couldn't load bookings"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleApprove = async (booking) => {
    setActingId(booking.id);
    try {
      await approveBooking(booking.id);
      toast.success(`Booking #${booking.id} approved`);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't approve booking");
    } finally {
      setActingId(null);
    }
  };

  const handleReject = async (booking) => {
    setActingId(booking.id);
    try {
      await rejectBooking(booking.id, "Rejected by admin");
      toast.success(`Booking #${booking.id} rejected`);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't reject booking");
    } finally {
      setActingId(null);
    }
  };

  const filtered = bookings
    .filter((b) => filter === "ALL" || b.adminStatus === filter)
    .filter((b) =>
      b.hotelName.toLowerCase().includes(search.toLowerCase()) ||
      b.userName.toLowerCase().includes(search.toLowerCase()) ||
      b.userEmail.toLowerCase().includes(search.toLowerCase())
    );

  return (
    <AdminLayout>
      <h1 className="text-3xl font-bold text-white mb-8">Manage Bookings</h1>

      <div className="flex flex-col sm:flex-row gap-4 mb-6 sm:items-center sm:justify-between">
        <div className="relative max-w-sm w-full">
          <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by hotel, guest name, or email..."
            className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400" />
        </div>

        <div className="flex gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                filter === f ? "bg-amber-400 text-black" : "bg-white/5 text-gray-300 hover:bg-white/10"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-white/5 border border-white/10 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-gray-400 border-b border-white/10">
            <tr>
              <th className="p-4">Booking ID</th>
              <th className="p-4">User</th>
              <th className="p-4">Hotel</th>
              <th className="p-4">Check-In</th>
              <th className="p-4">Check-Out</th>
              <th className="p-4">Guests</th>
              <th className="p-4">Total</th>
              <th className="p-4">Booking Date</th>
              <th className="p-4">Status</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={10} className="p-6 text-center text-gray-400">Loading...</td></tr>
            ) : error ? (
              <tr><td colSpan={10} className="p-6 text-center text-red-400">{error}</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={10} className="p-6 text-center text-gray-400">No bookings found.</td></tr>
            ) : filtered.map((b) => (
              <tr key={b.id} className="border-b border-white/5 text-gray-200 align-top">
                <td className="p-4">#{b.id}</td>
                <td className="p-4">
                  <div className="font-medium text-white">{b.userName}</div>
                  <div className="text-xs text-gray-400">{b.userEmail}</div>
                </td>
                <td className="p-4">{b.hotelName}</td>
                <td className="p-4">{b.checkInDate}</td>
                <td className="p-4">{b.checkOutDate}</td>
                <td className="p-4">{b.guests}</td>
                <td className="p-4">₹{(b.totalPrice || 0).toLocaleString("en-IN")}</td>
                <td className="p-4">{b.createdAt ? new Date(b.createdAt).toLocaleDateString("en-IN") : "-"}</td>
                <td className="p-4">
                  <span className={`text-xs px-2 py-1 rounded-full ${statusColor[b.adminStatus] || "bg-white/10 text-gray-300"}`}>
                    {b.adminStatus}
                  </span>
                </td>
                <td className="p-4">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setDetailsBooking(b)}
                      className="w-8 h-8 rounded-lg bg-white/10 text-gray-300 hover:bg-white/20 flex items-center justify-center"
                      title="View details"
                    >
                      <FaEye />
                    </button>
                    {b.adminStatus === "PENDING" && (
                      <>
                        <button
                          onClick={() => handleApprove(b)}
                          disabled={actingId === b.id}
                          className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 flex items-center justify-center disabled:opacity-50"
                          title="Approve"
                        >
                          <FaCheck />
                        </button>
                        <button
                          onClick={() => handleReject(b)}
                          disabled={actingId === b.id}
                          className="w-8 h-8 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 flex items-center justify-center disabled:opacity-50"
                          title="Reject"
                        >
                          <FaTimes />
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {detailsBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setDetailsBooking(null)}>
          <div
            className="w-full max-w-lg rounded-2xl bg-[#141414] border border-white/10 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-white">Booking #{detailsBooking.id}</h3>
              <button onClick={() => setDetailsBooking(null)} className="text-gray-400 hover:text-white"><FaTimes /></button>
            </div>
            {detailsBooking.hotel?.imageUrl && (
              <img src={detailsBooking.hotel.imageUrl} alt="" className="w-full h-40 object-cover rounded-xl mb-4" />
            )}
            <dl className="grid grid-cols-2 gap-y-3 text-sm">
              <dt className="text-gray-400">Guest</dt><dd className="text-white">{detailsBooking.userName}</dd>
              <dt className="text-gray-400">Email</dt><dd className="text-white">{detailsBooking.userEmail}</dd>
              <dt className="text-gray-400">Hotel</dt><dd className="text-white">{detailsBooking.hotelName}</dd>
              <dt className="text-gray-400">Check-In</dt><dd className="text-white">{detailsBooking.checkInDate}</dd>
              <dt className="text-gray-400">Check-Out</dt><dd className="text-white">{detailsBooking.checkOutDate}</dd>
              <dt className="text-gray-400">Guests</dt><dd className="text-white">{detailsBooking.guests}</dd>
              <dt className="text-gray-400">Total Amount</dt><dd className="text-white">₹{(detailsBooking.totalPrice || 0).toLocaleString("en-IN")}</dd>
              <dt className="text-gray-400">Booking Date</dt><dd className="text-white">{detailsBooking.createdAt ? new Date(detailsBooking.createdAt).toLocaleString("en-IN") : "-"}</dd>
              <dt className="text-gray-400">Admin Status</dt>
              <dd><span className={`text-xs px-2 py-1 rounded-full ${statusColor[detailsBooking.adminStatus]}`}>{detailsBooking.adminStatus}</span></dd>
              <dt className="text-gray-400">Payment Status</dt><dd className="text-white">{detailsBooking.bookingStatus}</dd>
            </dl>

            {detailsBooking.adminStatus === "PENDING" && (
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => { handleApprove(detailsBooking); setDetailsBooking(null); }}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-500 text-black font-semibold hover:bg-emerald-400 transition"
                >
                  Approve
                </button>
                <button
                  onClick={() => { handleReject(detailsBooking); setDetailsBooking(null); }}
                  className="flex-1 py-2.5 rounded-xl bg-red-500 text-white font-semibold hover:bg-red-400 transition"
                >
                  Reject
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
