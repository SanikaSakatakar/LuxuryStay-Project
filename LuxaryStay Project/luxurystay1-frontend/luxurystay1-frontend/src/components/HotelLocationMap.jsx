import { FaMapMarkedAlt, FaDirections, FaHospital, FaUtensils, FaLandmark } from "react-icons/fa";

// Real Google Maps Embed API — needs VITE_GOOGLE_MAPS_API_KEY in the
// frontend .env (Google Cloud Console -> APIs & Services -> Credentials,
// enable "Maps Embed API"). Falls back to a plain Google Maps search link
// so the page still works with zero setup.
export default function HotelLocationMap({ hotel }) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const hasCoords = hotel.latitude && hotel.longitude;
  const query = hasCoords ? `${hotel.latitude},${hotel.longitude}` : `${hotel.hotelName}, ${hotel.city}`;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;

  const nearby = [
    { label: "Restaurants", icon: FaUtensils, q: `restaurants near ${query}` },
    { label: "Hospitals", icon: FaHospital, q: `hospitals near ${query}` },
    { label: "Tourist Places", icon: FaLandmark, q: `tourist attractions near ${query}` },
  ];

  return (
    <div className="rounded-2xl overflow-hidden border border-white/10 bg-white/5">
      {apiKey ? (
        <iframe
          title="Hotel location"
          width="100%"
          height="280"
          style={{ border: 0 }}
          loading="lazy"
          src={`https://www.google.com/maps/embed/v1/place?key=${apiKey}&q=${encodeURIComponent(query)}`}
        />
      ) : (
        <div className="h-56 flex flex-col items-center justify-center text-center p-6 bg-white/5">
          <FaMapMarkedAlt className="text-amber-400 text-3xl mb-3" />
          <p className="text-gray-400 text-sm">
            Live map needs a Google Maps API key (<code className="text-amber-300">VITE_GOOGLE_MAPS_API_KEY</code>) —
            not set yet.
          </p>
        </div>
      )}

      <div className="p-4 flex flex-wrap gap-2">
        <a href={directionsUrl} target="_blank" rel="noreferrer"
          className="flex items-center gap-2 text-xs px-3 py-2 rounded-full bg-amber-400 text-black font-semibold hover:scale-105 transition">
          <FaDirections /> Get Directions
        </a>
        {nearby.map((n) => (
          <a key={n.label}
            href={`https://www.google.com/maps/search/${encodeURIComponent(n.q)}`}
            target="_blank" rel="noreferrer"
            className="flex items-center gap-2 text-xs px-3 py-2 rounded-full bg-white/10 text-gray-300 hover:bg-white/20 transition">
            <n.icon /> {n.label}
          </a>
        ))}
      </div>
    </div>
  );
}
