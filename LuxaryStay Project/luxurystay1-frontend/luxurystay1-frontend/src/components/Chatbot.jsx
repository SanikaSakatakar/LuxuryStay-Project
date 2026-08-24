import { useState, useRef, useEffect } from "react";
import { FaRobot, FaTimes, FaPaperPlane } from "react-icons/fa";
import { Link } from "react-router-dom";
import { askChatbot } from "../services/chatbotService";

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { from: "bot", text: "Hi! I'm your LuxuryStay assistant. Ask me about hotels, cities, budgets, bookings or cancellations.", hotels: [] },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;

    setMessages((m) => [...m, { from: "user", text, hotels: [] }]);
    setInput("");
    setLoading(true);

    try {
      const res = await askChatbot(text);
      setMessages((m) => [...m, { from: "bot", text: res.reply, hotels: res.hotels || [] }]);
    } catch {
      setMessages((m) => [...m, { from: "bot", text: "Sorry, I couldn't reach the assistant right now.", hotels: [] }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-black flex items-center justify-center shadow-lg shadow-amber-500/30 hover:scale-105 transition"
        aria-label="Open chat assistant"
      >
        {open ? <FaTimes size={20} /> : <FaRobot size={22} />}
      </button>

      {open && (
        <div className="fixed bottom-24 right-6 z-50 w-[340px] max-w-[92vw] h-[440px] bg-[#0f1420] border border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          <div className="bg-gradient-to-r from-amber-500 to-amber-600 text-black px-4 py-3 font-semibold flex items-center gap-2">
            <FaRobot /> LuxuryStay Assistant
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.from === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${
                  m.from === "user" ? "bg-amber-500 text-black" : "bg-white/10 text-gray-100"
                }`}>
                  <p>{m.text}</p>
                  {m.hotels?.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {m.hotels.map((h) => (
                        <Link
                          key={h.id}
                          to={`/hotel/${h.id}`}
                          className="block text-xs bg-black/30 rounded-lg px-2 py-1 hover:bg-black/50"
                        >
                          {h.hotelName} — {h.city} — ₹{h.pricePerNight}/night ★{h.rating}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && <p className="text-xs text-gray-400">Assistant is typing…</p>}
            <div ref={bottomRef} />
          </div>

          <div className="p-3 border-t border-white/10 flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="Ask about hotels, cities, budget..."
              className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
            />
            <button onClick={send} className="w-9 h-9 rounded-lg bg-amber-500 text-black flex items-center justify-center hover:bg-amber-400">
              <FaPaperPlane size={14} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
