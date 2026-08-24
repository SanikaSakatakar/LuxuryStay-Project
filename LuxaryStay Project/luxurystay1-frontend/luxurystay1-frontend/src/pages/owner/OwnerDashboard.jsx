import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FaHotel, FaClipboardList, FaRupeeSign, FaUsers, FaHourglassHalf, FaCalendarDay } from "react-icons/fa";
import OwnerLayout from "../../layouts/OwnerLayout";
import { getOwnerAnalytics } from "../../services/ownerService";

export default function OwnerDashboard() {
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    getOwnerAnalytics().catch((err) => {
      toast.error(err.response?.data?.message || "Couldn't load your analytics");
    }).then((data) => data && setSummary(data));
  }, []);

  if (!summary) return <OwnerLayout><p className="text-gray-400">Loading...</p></OwnerLayout>;

  const cards = [
    { label: "Total Hotels", value: summary.totalHotels, icon: FaHotel },
    { label: "Total Bookings", value: summary.totalBookings, icon: FaClipboardList },
    { label: "Today's Bookings", value: summary.todaysBookings, icon: FaCalendarDay },
    { label: "Total Revenue", value: `₹${Number(summary.totalRevenue || 0).toLocaleString("en-IN")}`, icon: FaRupeeSign },
    { label: "Pending Requests", value: summary.pendingRequests, icon: FaHourglassHalf },
    { label: "Total Customers", value: summary.totalCustomers, icon: FaUsers },
  ];

  return (
    <OwnerLayout>
      <h1 className="text-3xl font-bold text-white mb-8">Owner Dashboard</h1>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-5">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl bg-white/5 border border-white/10 p-6">
            <c.icon className="text-amber-400 text-2xl mb-3" />
            <p className="text-2xl font-bold text-white">{c.value}</p>
            <p className="text-gray-400 text-sm mt-1">{c.label}</p>
          </div>
        ))}
      </div>
      {summary.totalHotels === 0 && (
        <p className="text-gray-400 text-sm mt-8">You haven't added any hotels yet — go to "My Hotels" to add your first one.</p>
      )}
    </OwnerLayout>
  );
}
