import { useEffect, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { FaCalendarAlt, FaUserFriends, FaMapMarkerAlt, FaBed, FaDoorOpen } from "react-icons/fa";
import Layout from "../layouts/Layout";
import { getHotelById } from "../services/hotelService";
import { getRoomTypeById } from "../services/roomTypeService";
import { checkRoomAvailability } from "../services/bookingService";
import { useAuth } from "../context/AuthContext";
import { handleImageError } from "../utils/imageFallback";

const todayISO = () => new Date().toISOString().slice(0, 10);

export default function Booking() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const roomTypeId = searchParams.get("roomTypeId");

  const [hotel, setHotel] = useState(null);
  const [roomType, setRoomType] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checkIn, setCheckIn] = useState(todayISO());
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(2);
  const [numberOfRooms, setNumberOfRooms] = useState(1);
  const [availableRooms, setAvailableRooms] = useState(null); // null = not checked yet
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) {
      toast.error("Please login to book");
      navigate("/login");
      return;
    }
    Promise.all([
      getHotelById(id),
      roomTypeId ? getRoomTypeById(roomTypeId).catch(() => null) : Promise.resolve(null),
    ])
      .then(([h, rt]) => { setHotel(h); setRoomType(rt); setLoading(false); })
      .catch(() => setLoading(false));
  }, [id, roomTypeId, user, navigate]);

  // Live inventory check against the real backend whenever the room type or
  // dates change — this is what actually gets enforced at booking time, not
  // just a frontend guess.
  useEffect(() => {
    if (!roomType || !checkIn || !checkOut || new Date(checkOut) <= new Date(checkIn)) {
      setAvailableRooms(null);
      return;
    }
    let cancelled = false;
    setCheckingAvailability(true);
    checkRoomAvailability(roomType.id, checkIn, checkOut)
      .then((n) => { if (!cancelled) setAvailableRooms(n); })
      .catch(() => { if (!cancelled) setAvailableRooms(null); })
      .finally(() => { if (!cancelled) setCheckingAvailability(false); });
    return () => { cancelled = true; };
  }, [roomType, checkIn, checkOut]);

  const nightlyRate = roomType?.pricePerNight || hotel?.pricePerNight || 0;
  const nights = checkIn && checkOut
    ? Math.max(0, Math.round((new Date(checkOut) - new Date(checkIn)) / 86400000))
    : 0;
  const subtotal = hotel ? nights * nightlyRate * numberOfRooms : 0;
  const taxes = Math.round(subtotal * 0.12);
  const total = subtotal + taxes;
  const soldOut = roomType && availableRooms !== null && availableRooms < numberOfRooms;

  const handleContinue = (e) => {
    e.preventDefault();
    setError("");

    if (!checkOut) return setError("Please select a check-out date.");
    if (new Date(checkOut) <= new Date(checkIn)) return setError("Check-out must be after check-in.");
    if (nights < 1) return setError("Minimum stay is 1 night.");
    if (guests < 1) return setError("At least 1 guest is required.");
    if (roomType && guests > roomType.capacity * numberOfRooms) return setError(`This room type sleeps up to ${roomType.capacity} guests per room.`);
    if (soldOut) return setError(`Only ${availableRooms} room(s) left for those dates — please reduce the room count or change dates.`);

    navigate("/payment", {
      state: {
        hotelId: hotel.id,
        hotelName: hotel.hotelName,
        hotelImage: hotel.imageUrl,
        roomTypeId: roomType?.id || null,
        roomTypeName: roomType?.typeName || null,
        checkInDate: checkIn,
        checkOutDate: checkOut,
        guests,
        numberOfRooms,
        nights,
        subtotal,
        taxes,
        totalPrice: total,
      },
    });
  };

  if (loading) {
    return <Layout><div className="max-w-4xl mx-auto px-6 py-24 text-center text-gray-400">Loading...</div></Layout>;
  }
  if (!hotel) {
    return <Layout><div className="max-w-4xl mx-auto px-6 py-24 text-center text-gray-300">Hotel not found.</div></Layout>;
  }

  return (
    <Layout>
      <div className="max-w-5xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-3 gap-10">
        <form onSubmit={handleContinue} className="lg:col-span-2 rounded-3xl bg-white/5 border border-white/10 p-8">
          <h1 className="text-3xl font-bold text-white mb-1">Book Your Stay</h1>
          <p className="text-gray-400 mb-8 flex items-center gap-2 flex-wrap">
            <FaMapMarkerAlt className="text-amber-400" /> {hotel.hotelName}, {hotel.city}
            {roomType && (
              <span className="flex items-center gap-1 text-amber-300 bg-amber-500/10 px-3 py-1 rounded-full text-xs ml-2">
                <FaBed /> {roomType.typeName}
              </span>
            )}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="text-sm text-gray-300 block mb-2">Check-In</label>
              <div className="relative">
                <FaCalendarAlt className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-400" />
                <input
                  type="date" min={todayISO()} value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div>
              <label className="text-sm text-gray-300 block mb-2">Check-Out</label>
              <div className="relative">
                <FaCalendarAlt className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-400" />
                <input
                  type="date" min={checkIn} value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white outline-none focus:border-amber-400"
                />
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="text-sm text-gray-300 block mb-2">Guests</label>
              <div className="relative">
                <FaUserFriends className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-400" />
                <input
                  type="number" min={1} max={8} value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white outline-none focus:border-amber-400"
                />
              </div>
            </div>

            {roomType && (
              <div>
                <label className="text-sm text-gray-300 block mb-2">Number of Rooms</label>
                <div className="relative">
                  <FaDoorOpen className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-400" />
                  <input
                    type="number" min={1} max={10} value={numberOfRooms}
                    onChange={(e) => setNumberOfRooms(Math.max(1, Number(e.target.value)))}
                    className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white outline-none focus:border-amber-400"
                  />
                </div>
              </div>
            )}
          </div>

          {roomType && checkOut && new Date(checkOut) > new Date(checkIn) && (
            <p className={`text-sm mt-3 ${soldOut ? "text-red-400" : "text-emerald-400"}`}>
              {checkingAvailability
                ? "Checking availability…"
                : availableRooms === null
                  ? ""
                  : soldOut
                    ? `Only ${availableRooms} room(s) left for those dates.`
                    : `${availableRooms} room(s) available for those dates.`}
            </p>
          )}

          {error && <p className="text-red-400 text-sm mt-4">{error}</p>}

          <button
            type="submit"
            disabled={soldOut}
            className="w-full mt-8 py-4 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-bold hover:scale-105 transition disabled:opacity-50 disabled:hover:scale-100"
          >
            Continue to Payment
          </button>
        </form>

        <div className="rounded-3xl bg-white/5 border border-white/10 p-6 h-fit sticky top-24">
          <img src={hotel.imageUrl} alt={hotel.hotelName} onError={handleImageError} className="rounded-2xl h-40 w-full object-cover mb-4" />
          <h3 className="text-white font-bold text-lg">{hotel.hotelName}</h3>
          <p className="text-gray-400 text-sm mb-4">{hotel.city}</p>

          <div className="space-y-2 text-sm text-gray-300 border-t border-white/10 pt-4">
            <div className="flex justify-between"><span>₹{nightlyRate.toLocaleString("en-IN")} × {nights} night{nights !== 1 ? "s" : ""}{numberOfRooms > 1 ? ` × ${numberOfRooms} rooms` : ""}</span><span>₹{subtotal.toLocaleString("en-IN")}</span></div>
            <div className="flex justify-between"><span>Taxes & fees (12%)</span><span>₹{taxes.toLocaleString("en-IN")}</span></div>
          </div>

          <div className="flex justify-between text-white font-bold text-lg border-t border-white/10 mt-4 pt-4">
            <span>Total</span><span className="text-amber-400">₹{total.toLocaleString("en-IN")}</span>
          </div>
        </div>
      </div>
    </Layout>
  );
}
