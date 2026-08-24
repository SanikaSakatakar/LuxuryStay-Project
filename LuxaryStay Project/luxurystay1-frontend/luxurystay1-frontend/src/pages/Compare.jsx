import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { FaStar, FaCheckCircle, FaTimesCircle, FaArrowLeft } from "react-icons/fa";
import Layout from "../layouts/Layout";
import { getHotelById } from "../services/hotelService";
import { handleImageError } from "../utils/imageFallback";

const ROWS = [
  { label: "City", get: (h) => h.city },
  { label: "Category", get: (h) => h.category },
  { label: "Price / Night", get: (h) => `₹${h.pricePerNight?.toLocaleString("en-IN")}` },
  { label: "Rating", get: (h) => `${h.rating} ★` },
  { label: "Discount", get: (h) => (h.discountPercent ? `${h.discountPercent}% off` : "—") },
  { label: "Available Rooms", get: (h) => h.availableRooms ?? "—" },
];

export default function Compare() {
  const [searchParams] = useSearchParams();
  const ids = (searchParams.get("ids") || "").split(",").filter(Boolean);
  const [hotels, setHotels] = useState(null);

  useEffect(() => {
    if (ids.length === 0) return setHotels([]);
    Promise.all(ids.map((id) => getHotelById(id).catch(() => null)))
      .then((list) => setHotels(list.filter(Boolean)));
  }, [ids.join(",")]);

  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-6 py-16">
        <Link to="/hotels" className="text-gray-400 hover:text-amber-400 flex items-center gap-2 mb-6 text-sm">
          <FaArrowLeft /> Back to Hotels
        </Link>
        <h1 className="text-3xl font-bold text-white mb-8">Compare Hotels</h1>

        {!hotels ? (
          <p className="text-gray-400">Loading...</p>
        ) : hotels.length === 0 ? (
          <p className="text-gray-400">Select 2-3 hotels from the Hotels page (checkbox on each card) to compare them here.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full text-sm text-left bg-white/5">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="p-4 text-gray-400">Hotel</th>
                  {hotels.map((h) => (
                    <th key={h.id} className="p-4">
                      <img src={h.imageUrl} alt={h.hotelName} onError={handleImageError} className="w-full h-32 object-cover rounded-xl mb-2" />
                      <p className="text-white font-semibold">{h.hotelName}</p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROWS.map((row) => (
                  <tr key={row.label} className="border-b border-white/5">
                    <td className="p-4 text-gray-400 font-medium">{row.label}</td>
                    {hotels.map((h) => (
                      <td key={h.id} className="p-4 text-gray-200">{row.get(h)}</td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <td className="p-4 text-gray-400 font-medium">Amenities</td>
                  {hotels.map((h) => (
                    <td key={h.id} className="p-4">
                      <ul className="space-y-1">
                        {h.amenities?.map((a) => (
                          <li key={a} className="flex items-center gap-2 text-gray-300 text-xs">
                            <FaCheckCircle className="text-emerald-400" /> {a}
                          </li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4"></td>
                  {hotels.map((h) => (
                    <td key={h.id} className="p-4">
                      <Link to={`/hotel/${h.id}`} className="inline-block px-4 py-2 rounded-xl bg-amber-400 text-black text-sm font-semibold hover:scale-105 transition">
                        View Hotel
                      </Link>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
