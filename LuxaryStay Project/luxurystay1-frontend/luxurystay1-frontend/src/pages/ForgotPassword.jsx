import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { FaEnvelope, FaKey, FaLock } from "react-icons/fa";
import { forgotPassword, resetPassword } from "../services/userService";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState("request"); // "request" -> "reset"
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRequest = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await forgotPassword(email);
      // No SMTP configured on the backend yet, so the token comes back in
      // the response instead of an email — pre-fill it so the flow is
      // testable end-to-end. Wire a real mail sender in production and
      // remove this pre-fill.
      setToken(data.resetToken || "");
      setStep("reset");
      toast.success("Reset token generated");
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't find an account with that email");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) return toast.error("Password must be at least 6 characters");
    if (newPassword !== confirmPassword) return toast.error("Passwords do not match");

    setLoading(true);
    try {
      await resetPassword(token, newPassword);
      toast.success("Password reset — please login");
      navigate("/login");
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't reset password — token may have expired");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cover bg-center flex items-center justify-center relative"
      style={{ backgroundImage: "url('https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1600')" }}>
      <div className="absolute inset-0 bg-black/70" />
      <div className="relative z-10 backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-10 w-[430px] shadow-2xl">
        <h1 className="text-3xl font-bold text-white text-center">Forgot Password</h1>
        <p className="text-gray-300 text-center mt-3 mb-8">
          {step === "request" ? "We'll generate a reset token" : "Enter the token and your new password"}
        </p>

        {step === "request" ? (
          <form onSubmit={handleRequest}>
            <div className="relative mb-6">
              <FaEnvelope className="absolute left-4 top-5 text-white" />
              <input type="email" required placeholder="Email Address" value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-12 py-4 rounded-xl bg-white/20 border border-white/30 text-white placeholder-gray-300 outline-none focus:border-yellow-400" />
            </div>
            <button type="submit" disabled={loading} className="w-full py-4 rounded-xl bg-gradient-to-r from-yellow-400 to-orange-500 hover:scale-105 transition-all duration-300 text-black font-bold text-lg shadow-lg disabled:opacity-60">
              {loading ? "Sending..." : "Send Reset Link"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset}>
            <div className="relative mb-5">
              <FaKey className="absolute left-4 top-5 text-white" />
              <input required placeholder="Reset Token" value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full pl-12 py-4 rounded-xl bg-white/20 border border-white/30 text-white placeholder-gray-300 outline-none focus:border-yellow-400 font-mono text-sm" />
            </div>
            <div className="relative mb-5">
              <FaLock className="absolute left-4 top-5 text-white" />
              <input type="password" required placeholder="New Password" value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full pl-12 py-4 rounded-xl bg-white/20 border border-white/30 text-white placeholder-gray-300 outline-none focus:border-yellow-400" />
            </div>
            <div className="relative mb-6">
              <FaLock className="absolute left-4 top-5 text-white" />
              <input type="password" required placeholder="Confirm New Password" value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full pl-12 py-4 rounded-xl bg-white/20 border border-white/30 text-white placeholder-gray-300 outline-none focus:border-yellow-400" />
            </div>
            <button type="submit" disabled={loading} className="w-full py-4 rounded-xl bg-gradient-to-r from-yellow-400 to-orange-500 hover:scale-105 transition-all duration-300 text-black font-bold text-lg shadow-lg disabled:opacity-60">
              {loading ? "Resetting..." : "Reset Password"}
            </button>
          </form>
        )}

        <p className="text-center text-gray-300 mt-8">
          <Link to="/login" className="text-yellow-400 hover:underline">Back to Login</Link>
        </p>
      </div>
    </div>
  );
}
