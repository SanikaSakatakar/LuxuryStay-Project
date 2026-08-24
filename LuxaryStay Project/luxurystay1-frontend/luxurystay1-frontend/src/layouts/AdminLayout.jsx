import { NavLink } from "react-router-dom";
import { FaTachometerAlt, FaHotel, FaUsers, FaClipboardList, FaCrown, FaBed, FaTags, FaStar, FaRupeeSign, FaBell, FaCog } from "react-icons/fa";
import Navbar from "../components/Navbar";

const links = [
  { to: "/admin", label: "Dashboard", icon: FaTachometerAlt, end: true },
  { to: "/admin/hotels", label: "Hotels", icon: FaHotel },
  { to: "/admin/room-types", label: "Room Types", icon: FaBed },
  { to: "/admin/bookings", label: "Bookings", icon: FaClipboardList },
  { to: "/admin/users", label: "Users", icon: FaUsers },
  { to: "/admin/reviews", label: "Reviews", icon: FaStar },
  { to: "/admin/coupons", label: "Coupons", icon: FaTags },
  { to: "/admin/payments", label: "Payments", icon: FaRupeeSign },
  { to: "/admin/notifications", label: "Notifications", icon: FaBell },
  { to: "/admin/settings", label: "Settings", icon: FaCog },
];

export default function AdminLayout({ children }) {
  return (
    <div className="min-h-screen bg-[#0a0e17] flex flex-col">
      <Navbar />
      <div className="flex flex-1 max-w-7xl mx-auto w-full">
        <aside className="hidden md:flex flex-col w-64 shrink-0 border-r border-white/10 p-6 gap-2">
          <div className="flex items-center gap-2 mb-6 text-amber-400">
            <FaCrown /> <span className="text-white font-semibold">Admin Panel</span>
          </div>
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                  isActive ? "bg-amber-400/10 text-amber-400" : "text-gray-400 hover:bg-white/5 hover:text-white"
                }`
              }
            >
              <l.icon /> {l.label}
            </NavLink>
          ))}
        </aside>
        <main className="flex-1 p-6 md:p-10">{children}</main>
      </div>
    </div>
  );
}
