import { Link } from "react-router-dom";
import { FaCrown, FaInstagram, FaTwitter, FaFacebook, FaMapMarkerAlt, FaPhoneAlt, FaEnvelope } from "react-icons/fa";

export default function Footer() {
  return (
    <footer className="bg-black/60 border-t border-white/10 text-gray-300 mt-20">
      <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <FaCrown className="text-amber-400 text-xl" />
            <span className="text-xl font-bold text-white">
              Luxury<span className="text-amber-400">Stay</span>
            </span>
          </div>
          <p className="text-sm text-gray-400">
            Curated luxury stays across India — handpicked hotels, transparent pricing, zero hassle booking.
          </p>
          <div className="flex gap-4 mt-4 text-lg">
            <a href="#" aria-label="Instagram" className="hover:text-amber-400 transition"><FaInstagram /></a>
            <a href="#" aria-label="Twitter" className="hover:text-amber-400 transition"><FaTwitter /></a>
            <a href="#" aria-label="Facebook" className="hover:text-amber-400 transition"><FaFacebook /></a>
          </div>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-4">Explore</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/" className="hover:text-amber-400 transition">Home</Link></li>
            <li><Link to="/hotels" className="hover:text-amber-400 transition">Hotels</Link></li>
            <li><Link to="/about" className="hover:text-amber-400 transition">About Us</Link></li>
            <li><Link to="/contact" className="hover:text-amber-400 transition">Contact</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-4">Account</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/login" className="hover:text-amber-400 transition">Login</Link></li>
            <li><Link to="/register" className="hover:text-amber-400 transition">Register</Link></li>
            <li><Link to="/dashboard" className="hover:text-amber-400 transition">Dashboard</Link></li>
            <li><Link to="/profile" className="hover:text-amber-400 transition">Profile</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-4">Contact</h4>
          <ul className="space-y-3 text-sm">
            <li className="flex items-center gap-2"><FaMapMarkerAlt className="text-amber-400" /> Pune, Maharashtra, India</li>
            <li className="flex items-center gap-2"><FaPhoneAlt className="text-amber-400" /> +91 98765 43210</li>
            <li className="flex items-center gap-2"><FaEnvelope className="text-amber-400" /> support@luxurystay.com</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-5 text-center text-xs text-gray-500">
        © 2026 LuxuryStay. All Rights Reserved.
      </div>
    </footer>
  );
}
