import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { FaCrown, FaBars, FaTimes, FaUserCircle, FaMoon, FaSun, FaHeart } from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import toast from "react-hot-toast";
import NotificationBell from "./NotificationBell";

const links = [
  { to: "/", label: "Home" },
  { to: "/hotels", label: "Hotels" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, logout, isAdmin, isOwner } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.success("Logged out");
    navigate("/");
  };

  return (
    <nav className="sticky top-0 z-50 backdrop-blur-xl bg-black/40 border-b border-white/10">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <FaCrown className="text-amber-400 text-2xl" />
          <span className="text-2xl font-bold text-white tracking-wide">
            Luxury<span className="text-amber-400">Stay</span>
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-8">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `text-sm font-medium transition ${
                  isActive ? "text-amber-400" : "text-gray-300 hover:text-white"
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
          {user && !isAdmin && (
            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                `text-sm font-medium transition ${isActive ? "text-amber-400" : "text-gray-300 hover:text-white"}`
              }
            >
              Dashboard
            </NavLink>
          )}
          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `text-sm font-medium transition ${isActive ? "text-amber-400" : "text-gray-300 hover:text-white"}`
              }
            >
              Admin Dashboard
            </NavLink>
          )}
          {isOwner && (
            <NavLink
              to="/owner"
              className={({ isActive }) =>
                `text-sm font-medium transition ${isActive ? "text-amber-400" : "text-gray-300 hover:text-white"}`
              }
            >
              Owner
            </NavLink>
          )}
        </div>

        <div className="hidden md:flex items-center gap-4">
          {user && <NotificationBell />}
          <button
            onClick={toggleTheme}
            className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-amber-400 hover:bg-white/20 transition"
            aria-label="Toggle theme"
          >
            {isDark ? <FaSun /> : <FaMoon />}
          </button>

          {user ? (
            <>
              <Link to="/dashboard?tab=wishlist" className="text-gray-300 hover:text-amber-400 transition">
                <FaHeart />
              </Link>
              <Link to="/profile" className="flex items-center gap-2 text-white">
                <FaUserCircle className="text-xl text-amber-400" />
                <span className="text-sm">{user.fullName?.split(" ")[0]}</span>
              </Link>
              <button
                onClick={handleLogout}
                className="px-4 py-2 rounded-xl bg-white/10 text-white text-sm hover:bg-white/20 transition"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-gray-300 hover:text-white text-sm font-medium">
                Login
              </Link>
              <Link
                to="/register"
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-semibold text-sm hover:scale-105 transition"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>

        <button className="md:hidden text-white text-2xl" onClick={() => setOpen(!open)}>
          {open ? <FaTimes /> : <FaBars />}
        </button>
      </div>

      {open && (
        <div className="md:hidden bg-black/90 border-t border-white/10 px-6 py-6 flex flex-col gap-4">
          {links.map((l) => (
            <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className="text-gray-200">
              {l.label}
            </Link>
          ))}
          {user && !isAdmin && (
            <Link to="/dashboard" onClick={() => setOpen(false)} className="text-gray-200">Dashboard</Link>
          )}
          {isAdmin && (
            <Link to="/admin" onClick={() => setOpen(false)} className="text-gray-200">Admin Dashboard</Link>
          )}
          {user ? (
            <>
              <Link to="/profile" onClick={() => setOpen(false)} className="text-gray-200">Profile</Link>
              <button onClick={() => { handleLogout(); setOpen(false); }} className="text-left text-red-400">Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={() => setOpen(false)} className="text-gray-200">Login</Link>
              <Link to="/register" onClick={() => setOpen(false)} className="text-amber-400">Sign Up</Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
