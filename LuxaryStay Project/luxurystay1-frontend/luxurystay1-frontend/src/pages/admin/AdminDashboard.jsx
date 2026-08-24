import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FaHotel, FaUsers, FaClipboardList, FaRupeeSign, FaStar, FaBed } from "react-icons/fa";
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell,
} from "recharts";
import AdminLayout from "../../layouts/AdminLayout";
import {
  getAnalyticsSummary, getMonthlyRevenue, getMostBookedHotels,
  getLeastBookedHotels, getRecentBookingsAdmin,
} from "../../services/analyticsService";

const GOLD = "#d4af37";
const COLORS = ["#d4af37", "#10b981", "#60a5fa", "#f472b6", "#f59e0b"];

export default function AdminDashboard() {
  const [summary, setSummary] = useState(null);
  const [monthlyRevenue, setMonthlyRevenue] = useState([]);
  const [mostBooked, setMostBooked] = useState([]);
  const [leastBooked, setLeastBooked] = useState([]);
  const [recent, setRecent] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([
      getAnalyticsSummary(),
      getMonthlyRevenue(),
      getMostBookedHotels(),
      getLeastBookedHotels(),
      getRecentBookingsAdmin(),
    ])
      .then(([s, mr, mb, lb, r]) => {
        setSummary(s);
        setMonthlyRevenue(mr.map((row) => ({ month: row.month, revenue: row.revenue || 0 })));
        setMostBooked(mb.slice(0, 5));
        setLeastBooked(lb.slice(0, 5));
        setRecent(r.slice(0, 6));
      })
      .catch((err) => {
        setError(err.response?.data?.message || "Couldn't load dashboard analytics");
        toast.error("Couldn't load dashboard analytics");
      });
  }, []);

  if (error) return <AdminLayout><p className="text-red-400">{error}</p></AdminLayout>;
  if (!summary) return <AdminLayout><p className="text-gray-400">Loading analytics...</p></AdminLayout>;

  const cards = [
    { label: "Total Hotels", value: summary.totalHotels, icon: FaHotel },
    { label: "Total Users", value: summary.totalUsers, icon: FaUsers },
    { label: "Active Users", value: summary.activeUsers, icon: FaUsers },
    { label: "Total Bookings", value: summary.totalBookings, icon: FaClipboardList },
    { label: "Pending Approval", value: summary.pendingApproval, icon: FaClipboardList },
    { label: "Approved Bookings", value: summary.approvedBookings, icon: FaClipboardList },
    { label: "Rejected Bookings", value: summary.rejectedBookings, icon: FaClipboardList },
    { label: "Cancelled Bookings", value: summary.cancelledBookings, icon: FaClipboardList },
    { label: "Total Revenue", value: `₹${Number(summary.totalRevenue || 0).toLocaleString("en-IN")}`, icon: FaRupeeSign },
    { label: "Occupancy Rate", value: `${Number(summary.occupancyRate || 0).toFixed(1)}%`, icon: FaBed },
  ];

  return (
    <AdminLayout>
      <h1 className="text-3xl font-bold text-white mb-8">Revenue &amp; Booking Analytics</h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl bg-white/5 border border-white/10 p-5">
            <c.icon className="text-amber-400 text-xl mb-3" />
            <p className="text-xl font-bold text-white">{c.value}</p>
            <p className="text-gray-400 text-xs mt-1">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl bg-white/5 border border-white/10 p-6 mb-8">
        <h3 className="text-white font-semibold mb-6">Monthly Revenue</h3>
        {monthlyRevenue.length === 0 ? (
          <p className="text-gray-400 text-sm">Not enough booking data yet to chart revenue.</p>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={monthlyRevenue}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff1a" />
              <XAxis dataKey="month" stroke="#9ca3af" fontSize={12} />
              <YAxis stroke="#9ca3af" fontSize={12} />
              <Tooltip contentStyle={{ background: "#1a1a1a", border: "1px solid #333", color: "#fff" }} />
              <Line type="monotone" dataKey="revenue" stroke={GOLD} strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        <div className="rounded-2xl bg-white/5 border border-white/10 p-6">
          <h3 className="text-white font-semibold mb-6">Most Booked Hotels</h3>
          {mostBooked.length === 0 ? <p className="text-gray-400 text-sm">No bookings yet.</p> : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={mostBooked} layout="vertical" margin={{ left: 20 }}>
                <XAxis type="number" stroke="#9ca3af" fontSize={12} allowDecimals={false} />
                <YAxis type="category" dataKey="hotelName" stroke="#9ca3af" fontSize={11} width={110} />
                <Tooltip contentStyle={{ background: "#1a1a1a", border: "1px solid #333", color: "#fff" }} />
                <Bar dataKey="bookingCount" radius={[0, 6, 6, 0]}>
                  {mostBooked.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="rounded-2xl bg-white/5 border border-white/10 p-6">
          <h3 className="text-white font-semibold mb-6">Least Booked Hotels</h3>
          {leastBooked.length === 0 ? <p className="text-gray-400 text-sm">No bookings yet.</p> : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={leastBooked} dataKey="bookingCount" nameKey="hotelName" outerRadius={90} label>
                  {leastBooked.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: "#1a1a1a", border: "1px solid #333", color: "#fff" }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="rounded-2xl bg-white/5 border border-white/10 p-6">
        <h3 className="text-white font-semibold mb-6">Recent Bookings</h3>
        {recent.length === 0 ? <p className="text-gray-400 text-sm">No recent bookings.</p> : (
          <div className="space-y-3">
            {recent.map((b) => (
              <div key={b.id} className="flex items-center justify-between text-sm border-b border-white/5 pb-2">
                <span className="text-gray-200">{b.hotel?.hotelName || "Hotel"} — {b.user?.fullName || "Guest"}</span>
                <span className="text-gray-400">{b.checkInDate} → {b.checkOutDate}</span>
                <span className={`px-2 py-0.5 rounded-full text-xs ${
                  b.bookingStatus === "CANCELLED" ? "bg-red-500/20 text-red-300" : "bg-emerald-500/20 text-emerald-300"
                }`}>{b.bookingStatus}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
