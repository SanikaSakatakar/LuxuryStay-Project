import { useState } from "react";
import toast from "react-hot-toast";
import { FaMapMarkerAlt, FaPhoneAlt, FaEnvelope, FaPaperPlane } from "react-icons/fa";
import Layout from "../layouts/Layout";

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    await new Promise((r) => setTimeout(r, 800));
    setSending(false);
    toast.success("Message sent! We'll get back to you soon.");
    setForm({ name: "", email: "", message: "" });
  };

  return (
    <Layout>
      <div className="max-w-5xl mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-2 gap-10">
        <div>
          <span className="uppercase tracking-[0.3em] text-amber-400 text-xs font-semibold">Get In Touch</span>
          <h1 className="text-4xl font-bold text-white mt-3 mb-6">Contact Us</h1>
          <p className="text-gray-400 mb-8">Questions about a booking or a property? Reach out — our concierge team replies within a day.</p>

          <div className="space-y-5 text-gray-300">
            <p className="flex items-center gap-3"><FaMapMarkerAlt className="text-amber-400" /> Pune, Maharashtra, India</p>
            <p className="flex items-center gap-3"><FaPhoneAlt className="text-amber-400" /> +91 98765 43210</p>
            <p className="flex items-center gap-3"><FaEnvelope className="text-amber-400" /> support@luxurystay.com</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="rounded-3xl bg-white/5 border border-white/10 p-8">
          <input required placeholder="Your Name" value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400 mb-4" />
          <input required type="email" placeholder="Your Email" value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400 mb-4" />
          <textarea required rows={5} placeholder="Your Message" value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/10 text-white placeholder-gray-500 outline-none focus:border-amber-400 mb-4 resize-none" />
          <button type="submit" disabled={sending}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-bold flex items-center justify-center gap-2 hover:scale-105 transition disabled:opacity-50">
            <FaPaperPlane /> {sending ? "Sending..." : "Send Message"}
          </button>
        </form>
      </div>
    </Layout>
  );
}
