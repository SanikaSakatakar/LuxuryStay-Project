import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  FaHotel, FaWallet, FaCalendarCheck, FaTimesCircle, FaHeart, FaEdit, FaHistory,
  FaFileDownload, FaCheck, FaBell, FaStar, FaLock, FaPlaneDeparture, FaClipboardList,
} from "react-icons/fa";
import Layout from "../layouts/Layout";
import StarRating from "../components/StarRating";
import { RowSkeleton } from "../components/Skeleton";
import { getMyBookings, cancelBookingById, modifyBooking, getBookingTimeline, invoiceUrl } from "../services/bookingService";
import { getWishlistHotels, toggleWishlist } from "../services/wishlistService";
import { getMyReviews } from "../services/reviewService";
import { getMyNotifications, markNotificationRead, markAllNotificationsRead } from "../services/notificationService";
import { changePassword } from "../services/userService";
import { useAuth } from "../context/AuthContext";
import { handleImageError } from "../utils/imageFallback";

const statusColor = {
  CONFIRMED: "bg-emerald-500/20 text-emerald-400",
  MODIFIED: "bg-blue-500/20 text-blue-400",
  PENDING: "bg-amber-500/20 text-amber-400",
  COMPLETED: "bg-blue-500/20 text-blue-400",
  CANCELLED: "bg-red-500/20 text-red-400",
};

// Separate from bookingStatus above — this is the admin-approval outcome
// (PENDING / APPROVED / REJECTED) set from the Admin Dashboard.
const adminStatusColor = {
  PENDING: "bg-amber-500/20 text-amber-400",
  APPROVED: "bg-emerald-500/20 text-emerald-400",
  REJECTED: "bg-red-500/20 text-red-400",
};

const notifTypeColor = {
  BOOKING: "bg-blue-500/20 text-blue-400",
  PAYMENT: "bg-emerald-500/20 text-emerald-400",
  COUPON: "bg-amber-500/20 text-amber-400",
  CANCELLATION: "bg-red-500/20 text-red-400",
  HOTEL: "bg-purple-500/20 text-purple-300",
  SYSTEM: "bg-white/10 text-gray-300",
};

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "upcoming", label: "Upcoming Trips" },
  { key: "history", label: "Booking History" },
  { key: "wishlist", label: "Wishlist" },
  { key: "reviews", label: "Reviews" },
  { key: "payments", label: "Payments" },
  { key: "notifications", label: "Notifications" },
  { key: "security", label: "Security" },
];

export default function Dashboard() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTab] = useState(searchParams.get("tab") || "overview");
  const [bookings, setBookings] = useState([]);
  const [wishlistHotels, setWishlistHotels] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modifyingId, setModifyingId] = useState(null);
  const [modifyForm, setModifyForm] = useState({ checkInDate: "", checkOutDate: "", guests: 1 });
  const [timelineId, setTimelineId] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [pwForm, setPwForm] = useState({ current: "", next: "", confirm: "" });
  const [pwSaving, setPwSaving] = useState(false);

  const loadAll = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [b, wl, rv, nt] = await Promise.all([
        getMyBookings(user.email),
        getWishlistHotels(),
        getMyReviews(user.email).catch(() => []),
        getMyNotifications().catch(() => []),
      ]);
      setBookings(b);
      setWishlistHotels(wl);
      setReviews(rv);
      setNotifications(nt);
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't load your dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, [user]);

  const changeTab = (t) => {
    setTab(t);
    setSearchParams(t === "overview" ? {} : { tab: t });
  };

  const handleCancel = async (booking) => {
    const reason = window.prompt("Reason for cancellation (optional):", "Change of plans") || "Cancelled by user";
    try {
      await cancelBookingById(booking.id, reason);
      toast.success("Booking cancelled");
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't cancel booking");
    }
  };

  const openModify = (b) => {
    setModifyingId(b.id);
    setModifyForm({ checkInDate: b.checkInDate, checkOutDate: b.checkOutDate, guests: b.guests });
  };

  const submitModify = async (bookingId) => {
    try {
      await modifyBooking(bookingId, modifyForm);
      toast.success("Booking updated");
      setModifyingId(null);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't modify booking");
    }
  };

  const toggleTimeline = async (b) => {
    if (timelineId === b.id) return setTimelineId(null);
    try {
      const t = await getBookingTimeline(b.id);
      setTimeline(t);
      setTimelineId(b.id);
    } catch {
      toast.error("Couldn't load booking timeline");
    }
  };

  const handleRemoveWishlist = async (id) => {
    try {
      await toggleWishlist(id, true);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't update wishlist");
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      setNotifications((list) => list.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch (err) {
      toast.error("Couldn't update notification");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((list) => list.map((n) => ({ ...n, read: true })));
    } catch (err) {
      toast.error("Couldn't update notifications");
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.next !== pwForm.confirm) {
      toast.error("New passwords don't match");
      return;
    }
    if (pwForm.next.length < 6) {
      toast.error("New password must be at least 6 characters");
      return;
    }
    setPwSaving(true);
    try {
      await changePassword({ current: pwForm.current, next: pwForm.next });
      toast.success("Password updated");
      setPwForm({ current: "", next: "", confirm: "" });
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't update password");
    } finally {
      setPwSaving(false);
    }
  };

  const today = new Date().toISOString().slice(0, 10);
  const upcomingBookings = bookings.filter((b) => b.bookingStatus !== "CANCELLED" && b.checkOutDate >= today);
  const historyBookings = bookings.filter((b) => b.bookingStatus === "CANCELLED" || b.checkOutDate < today);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const stats = {
    total: bookings.length,
    confirmed: bookings.filter((b) => b.bookingStatus === "CONFIRMED").length,
    spent: bookings.filter((b) => b.bookingStatus !== "CANCELLED").reduce((s, b) => s + b.totalPrice, 0),
    wishlist: wishlistHotels.length,
  };

  const renderBookingCard = (b) => (
    <div key={b.id} className="rounded-2xl bg-white/5 border border-white/10 p-5">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
        <img src={b.hotel?.imageUrl} alt={b.hotel?.hotelName} onError={handleImageError} className="w-full sm:w-28 h-20 rounded-xl object-cover" />
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h3 className="text-white font-semibold">{b.hotel?.hotelName || "Hotel"}</h3>
            <span className={`text-xs px-2 py-1 rounded-full font-semibold ${adminStatusColor[b.adminStatus] || "bg-white/10 text-gray-300"}`}>
              Admin: {b.adminStatus || "PENDING"}
            </span>
            <span className={`text-xs px-2 py-1 rounded-full font-semibold ${statusColor[b.bookingStatus] || "bg-white/10 text-gray-300"}`}>{b.bookingStatus}</span>
            {b.roomType && <span className="text-xs px-2 py-1 rounded-full bg-white/10 text-gray-300">{b.roomType.typeName}</span>}
          </div>
          <p className="text-gray-400 text-sm mt-1">{b.checkInDate} → {b.checkOutDate} · {b.guests} guest{b.guests !== 1 ? "s" : ""}</p>
          <p className="text-amber-400 font-semibold mt-1">
            ₹{b.totalPrice.toLocaleString("en-IN")}
            {b.couponCode && <span className="text-emerald-400 text-xs ml-2">Coupon {b.couponCode} applied</span>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={invoiceUrl(b.id)} target="_blank" rel="noreferrer"
            className="px-3 py-2 rounded-xl bg-white/10 text-gray-300 text-xs font-semibold hover:bg-white/20 transition flex items-center gap-1"
          >
            <FaFileDownload /> Invoice
          </a>
          <button
            onClick={() => toggleTimeline(b)}
            className="px-3 py-2 rounded-xl bg-white/10 text-gray-300 text-xs font-semibold hover:bg-white/20 transition flex items-center gap-1"
          >
            <FaHistory /> Timeline
          </button>
          {(b.bookingStatus === "CONFIRMED" || b.bookingStatus === "MODIFIED") && (
            <>
              <button
                onClick={() => openModify(b)}
                className="px-3 py-2 rounded-xl bg-blue-500/10 text-blue-400 text-xs font-semibold hover:bg-blue-500/20 transition flex items-center gap-1"
              >
                <FaEdit /> Modify
              </button>
              <button
                onClick={() => handleCancel(b)}
                className="px-3 py-2 rounded-xl bg-red-500/10 text-red-400 text-xs font-semibold hover:bg-red-500/20 transition flex items-center gap-1"
              >
                <FaTimesCircle /> Cancel
              </button>
            </>
          )}
        </div>
      </div>

      {modifyingId === b.id && (
        <div className="mt-4 pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className="text-xs text-gray-400 block mb-1">Check-In</label>
            <input type="date" value={modifyForm.checkInDate}
              onChange={(e) => setModifyForm({ ...modifyForm, checkInDate: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/10 text-white text-sm" />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Check-Out</label>
            <input type="date" value={modifyForm.checkOutDate}
              onChange={(e) => setModifyForm({ ...modifyForm, checkOutDate: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/10 text-white text-sm" />
          </div>
          <div>
            <label className="text-xs text-gray-400 block mb-1">Guests</label>
            <input type="number" min={1} value={modifyForm.guests}
              onChange={(e) => setModifyForm({ ...modifyForm, guests: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/10 text-white text-sm" />
          </div>
          <div className="flex gap-2">
            <button onClick={() => submitModify(b.id)} className="flex-1 py-2 rounded-lg bg-amber-400 text-black text-sm font-semibold hover:scale-105 transition">Save</button>
            <button onClick={() => setModifyingId(null)} className="flex-1 py-2 rounded-lg bg-white/10 text-gray-300 text-sm">Cancel</button>
          </div>
        </div>
      )}

      {timelineId === b.id && (
        <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap gap-3">
          {timeline.map((stage, i) => (
            <div key={i} className={`flex items-center gap-2 text-xs px-3 py-1.5 rounded-full ${
              stage.done === "true" ? "bg-emerald-500/20 text-emerald-400" : "bg-white/5 text-gray-500"
            }`}>
              {stage.done === "true" && <FaCheck size={10} />} {stage.stage}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-6 py-12">
        <h1 className="text-3xl font-bold text-white">Welcome back, {user?.fullName?.split(" ")[0]} 👋</h1>
        <p className="text-gray-400 mt-1">Here's what's happening with your stays.</p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mt-8">
          {[
            { label: "Total Bookings", value: stats.total, icon: FaHotel },
            { label: "Confirmed", value: stats.confirmed, icon: FaCalendarCheck },
            { label: "Total Spent", value: `₹${stats.spent.toLocaleString("en-IN")}`, icon: FaWallet },
            { label: "Wishlist", value: stats.wishlist, icon: FaHeart },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl bg-white/5 border border-white/10 p-5">
              <s.icon className="text-amber-400 text-xl mb-2" />
              <p className="text-2xl font-bold text-white">{s.value}</p>
              <p className="text-gray-400 text-xs mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="flex gap-2 mt-10 border-b border-white/10 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => changeTab(t.key)}
              className={`px-5 py-3 text-sm font-semibold whitespace-nowrap border-b-2 transition flex items-center gap-2 ${
                tab === t.key ? "border-amber-400 text-amber-400" : "border-transparent text-gray-400 hover:text-white"
              }`}
            >
              {t.label}
              {t.key === "notifications" && unreadCount > 0 && (
                <span className="text-[10px] bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center">{unreadCount}</span>
              )}
            </button>
          ))}
        </div>

        {tab === "overview" && (
          <div className="mt-6 space-y-4">
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => <RowSkeleton key={i} />)
            ) : bookings.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-gray-400">No bookings yet.</p>
                <Link to="/hotels" className="text-amber-400 hover:underline mt-2 inline-block">Browse hotels</Link>
              </div>
            ) : (
              bookings.slice(0, 3).map(renderBookingCard)
            )}
          </div>
        )}

        {tab === "upcoming" && (
          <div className="mt-6 space-y-4">
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => <RowSkeleton key={i} />)
            ) : upcomingBookings.length === 0 ? (
              <div className="text-center py-16">
                <FaPlaneDeparture className="text-gray-600 text-3xl mx-auto mb-3" />
                <p className="text-gray-400">No upcoming trips.</p>
                <Link to="/hotels" className="text-amber-400 hover:underline mt-2 inline-block">Plan your next stay</Link>
              </div>
            ) : (
              upcomingBookings.map(renderBookingCard)
            )}
          </div>
        )}

        {tab === "history" && (
          <div className="mt-6 space-y-4">
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => <RowSkeleton key={i} />)
            ) : historyBookings.length === 0 ? (
              <div className="text-center py-16">
                <FaClipboardList className="text-gray-600 text-3xl mx-auto mb-3" />
                <p className="text-gray-400">No past bookings yet.</p>
              </div>
            ) : (
              historyBookings.map(renderBookingCard)
            )}
          </div>
        )}

        {tab === "wishlist" && (
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => <RowSkeleton key={i} />)
            ) : wishlistHotels.length === 0 ? (
              <div className="col-span-full text-center py-16">
                <p className="text-gray-400">Your wishlist is empty.</p>
                <Link to="/hotels" className="text-amber-400 hover:underline mt-2 inline-block">Find hotels you love</Link>
              </div>
            ) : (
              wishlistHotels.map((h) => (
                <div key={h.id} className="rounded-2xl bg-white/5 border border-white/10 overflow-hidden">
                  <img src={h.imageUrl} alt={h.hotelName} onError={handleImageError} className="h-40 w-full object-cover" />
                  <div className="p-4">
                    <h3 className="text-white font-semibold">{h.hotelName}</h3>
                    <StarRating rating={h.rating || 0} />
                    <div className="flex justify-between items-center mt-3">
                      <Link to={`/hotel/${h.id}`} className="text-amber-400 text-sm font-semibold hover:underline">View</Link>
                      <button onClick={() => handleRemoveWishlist(h.id)} className="text-red-400 text-sm hover:underline">Remove</button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "reviews" && (
          <div className="mt-6 space-y-4">
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => <RowSkeleton key={i} />)
            ) : reviews.length === 0 ? (
              <div className="text-center py-16">
                <FaStar className="text-gray-600 text-3xl mx-auto mb-3" />
                <p className="text-gray-400">You haven't written any reviews yet.</p>
              </div>
            ) : (
              reviews.map((r) => (
                <div key={r.id} className="rounded-2xl bg-white/5 border border-white/10 p-5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <Link to={`/hotel/${r.hotelId}`} className="text-white font-semibold hover:text-amber-400">{r.hotelName}</Link>
                    <StarRating rating={r.rating} />
                  </div>
                  <p className="text-gray-400 text-sm mt-2">{r.comment}</p>
                  {r.verifiedStay && <span className="text-xs text-emerald-400 mt-2 inline-block">Verified Stay</span>}
                </div>
              ))
            )}
          </div>
        )}

        {tab === "payments" && (
          <div className="mt-6 space-y-4">
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => <RowSkeleton key={i} />)
            ) : bookings.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-gray-400">No payments or invoices yet.</p>
              </div>
            ) : (
              bookings.map((b) => (
                <div key={b.id} className="rounded-2xl bg-white/5 border border-white/10 p-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-white font-semibold">{b.hotel?.hotelName || "Hotel"}</p>
                    <p className="text-gray-400 text-sm">{b.checkInDate} → {b.checkOutDate}</p>
                  </div>
                  <p className="text-amber-400 font-semibold">₹{b.totalPrice.toLocaleString("en-IN")}</p>
                  <span className={`text-xs px-2 py-1 rounded-full font-semibold ${statusColor[b.bookingStatus] || "bg-white/10 text-gray-300"}`}>{b.bookingStatus}</span>
                  <a href={invoiceUrl(b.id)} target="_blank" rel="noreferrer"
                    className="px-3 py-2 rounded-xl bg-white/10 text-gray-300 text-xs font-semibold hover:bg-white/20 transition flex items-center gap-1">
                    <FaFileDownload /> Invoice
                  </a>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "notifications" && (
          <div className="mt-6">
            {notifications.length > 0 && (
              <div className="flex justify-end mb-3">
                <button onClick={handleMarkAllRead} className="text-amber-400 text-sm hover:underline">Mark all as read</button>
              </div>
            )}
            <div className="space-y-3">
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => <RowSkeleton key={i} />)
              ) : notifications.length === 0 ? (
                <div className="text-center py-16">
                  <FaBell className="text-gray-600 text-3xl mx-auto mb-3" />
                  <p className="text-gray-400">No notifications yet.</p>
                </div>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className={`rounded-2xl border p-4 flex items-start justify-between gap-3 ${n.read ? "bg-white/5 border-white/10" : "bg-amber-400/5 border-amber-400/20"}`}>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-white font-medium">{n.title}</span>
                        <span className={`text-xs px-2 py-1 rounded-full ${notifTypeColor[n.type] || notifTypeColor.SYSTEM}`}>{n.type}</span>
                      </div>
                      <p className="text-gray-400 text-sm mt-1">{n.message}</p>
                    </div>
                    {!n.read && (
                      <button onClick={() => handleMarkRead(n.id)} className="text-xs text-amber-400 hover:underline shrink-0">Mark read</button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === "security" && (
          <div className="mt-6 max-w-md">
            <form onSubmit={handlePasswordChange} className="rounded-2xl bg-white/5 border border-white/10 p-6">
              <h3 className="text-white font-semibold mb-4 flex items-center gap-2"><FaLock className="text-amber-400" /> Change Password</h3>
              <input required type="password" placeholder="Current password" value={pwForm.current}
                onChange={(e) => setPwForm({ ...pwForm, current: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400 mb-3" />
              <input required type="password" placeholder="New password" value={pwForm.next}
                onChange={(e) => setPwForm({ ...pwForm, next: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400 mb-3" />
              <input required type="password" placeholder="Confirm new password" value={pwForm.confirm}
                onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400 mb-4" />
              <button type="submit" disabled={pwSaving} className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-bold hover:scale-105 transition disabled:opacity-50">
                {pwSaving ? "Saving..." : "Update Password"}
              </button>
            </form>
            <Link to="/profile" className="block text-center text-amber-400 text-sm hover:underline mt-4">Edit profile details →</Link>
          </div>
        )}
      </div>
    </Layout>
  );
}
