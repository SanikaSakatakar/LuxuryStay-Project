import { NavLink } from "react-router-dom";
import { FaTachometerAlt, FaHotel, FaClipboardList, FaCrown, FaBed } from "react-icons/fa";
import Navbar from "../components/Navbar";

const links = [
  { to: "/owner", label: "Dashboard", icon: FaTachometerAlt, end: true },
  { to: "/owner/hotels", label: "My Hotels", icon: FaHotel },
  { to: "/owner/room-types", label: "Room Types", icon: FaBed },
  { to: "/owner/bookings", label: "Bookings", icon: FaClipboardList },
];

export default function OwnerLayout({ children }) {
  return (
    <div className="min-h-screen bg-[#0a0e17] flex flex-col">
      <Navbar />
      <div className="flex flex-1">
        <aside className="w-64 bg-white/5 border-r border-white/10 p-6 hidden md:block">
          <div className="flex items-center gap-2 mb-10 text-amber-400 font-bold text-lg">
            <FaCrown /> Owner Panel
          </div>
          <nav className="space-y-2">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                    isActive ? "bg-amber-400/10 text-amber-400" : "text-gray-300 hover:bg-white/5 hover:text-white"
                  }`
                }
              >
                <l.icon /> {l.label}
              </NavLink>
            ))}
          </nav>
        </aside>
        <main className="flex-1 p-6 md:p-10">{children}</main>
      </div>
    </div>
  );
}
