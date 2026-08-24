import { useEffect, useRef, useState } from "react";
import { FaBell, FaCheckDouble } from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import { getMyNotifications, getUnreadCount, markNotificationRead, markAllNotificationsRead } from "../services/notificationService";

const typeColor = {
  BOOKING: "bg-emerald-500/20 text-emerald-400",
  PAYMENT: "bg-blue-500/20 text-blue-400",
  COUPON: "bg-amber-500/20 text-amber-400",
  CANCELLATION: "bg-red-500/20 text-red-400",
  HOTEL: "bg-purple-500/20 text-purple-400",
  SYSTEM: "bg-gray-500/20 text-gray-400",
};

export default function NotificationBell() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const ref = useRef(null);

  const load = async () => {
    if (!user) return;
    try {
      const [list, count] = await Promise.all([getMyNotifications(), getUnreadCount()]);
      setNotifications(list);
      setUnread(count);
    } catch {
      /* silent — bell just stays empty if the call fails */
    }
  };

  useEffect(() => {
    load();
    const interval = setInterval(load, 30000); // poll every 30s
    return () => clearInterval(interval);
  }, [user]);

  useEffect(() => {
    const onClickOutside = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  if (!user) return null;

  const handleOpen = () => {
    setOpen((o) => !o);
  };

  const handleReadOne = async (id) => {
    await markNotificationRead(id);
    load();
  };

  const handleReadAll = async () => {
    await markAllNotificationsRead();
    load();
  };

  return (
    <div className="relative" ref={ref}>
      <button onClick={handleOpen} className="relative text-gray-300 hover:text-amber-400 transition p-2">
        <FaBell size={18} />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-h-96 overflow-y-auto bg-[#0f1420] border border-white/10 rounded-2xl shadow-2xl z-50">
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
            <span className="text-white font-semibold text-sm">Notifications</span>
            {unread > 0 && (
              <button onClick={handleReadAll} className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1">
                <FaCheckDouble /> Mark all read
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <p className="text-gray-500 text-sm text-center py-8">No notifications yet</p>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                onClick={() => handleReadOne(n.id)}
                className={`w-full text-left px-4 py-3 border-b border-white/5 hover:bg-white/5 transition ${n.read ? "opacity-60" : ""}`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full ${typeColor[n.type] || "bg-white/10 text-gray-300"}`}>{n.type}</span>
                  {!n.read && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
                </div>
                <p className="text-white text-sm font-medium">{n.title}</p>
                <p className="text-gray-400 text-xs mt-0.5">{n.message}</p>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
