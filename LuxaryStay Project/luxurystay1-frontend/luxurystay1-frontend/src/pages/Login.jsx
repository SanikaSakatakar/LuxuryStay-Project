import { useState } from "react";
import { motion } from "framer-motion";
import { FaEnvelope, FaLock, FaEye, FaEyeSlash, FaCrown } from "react-icons/fa";
import toast from "react-hot-toast";
import { loginUser } from "../services/authService";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const data = await loginUser(email, password);
      login(data);
      toast.success("Login Successful");
      navigate(location.state?.from || "/dashboard");
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        (err.request && !err.response
          ? "Can't reach the server — is the backend running on localhost:8080?"
          : "Invalid email or password");
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-cover bg-center flex items-center justify-center relative"
      style={{ backgroundImage: "url('https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1600')" }}
    >
      <div className="absolute inset-0 bg-black/70"></div>

      <motion.div
        className="relative z-10"
        initial={{ opacity: 0, y: 80, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.8 }}
      >
        <form onSubmit={handleLogin} className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-10 w-[430px] shadow-2xl">
          <Link to="/" className="flex items-center justify-center gap-2 mb-4 text-amber-400">
            <FaCrown className="text-2xl" />
          </Link>

          <h1 className="text-4xl font-bold text-white text-center">Welcome Back</h1>
          <p className="text-gray-300 text-center mt-3 mb-8">Login to your LuxuryStay account</p>

          <div className="relative mb-5">
            <FaEnvelope className="absolute left-4 top-5 text-white text-lg" />
            <input
              type="email" placeholder="Email Address" value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-12 pr-4 py-4 rounded-xl bg-white/20 border border-white/30 text-white placeholder-gray-300 outline-none focus:border-yellow-400"
              required
            />
          </div>

          <div className="relative mb-6">
            <FaLock className="absolute left-4 top-5 text-white text-lg" />
            <input
              type={showPassword ? "text" : "password"} placeholder="Password" value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-12 pr-12 py-4 rounded-xl bg-white/20 border border-white/30 text-white placeholder-gray-300 outline-none focus:border-yellow-400"
              required
            />
            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-5 text-white">
              {showPassword ? <FaEyeSlash /> : <FaEye />}
            </button>
          </div>

          <div className="flex justify-between items-center text-white text-sm mb-6">
            <label className="flex items-center">
              <input type="checkbox" className="mr-2" />
              Remember Me
            </label>
            <Link to="/forgot-password" className="hover:text-yellow-400">Forgot Password?</Link>
          </div>

          <button
            type="submit" disabled={loading}
            className="w-full py-4 rounded-xl bg-gradient-to-r from-yellow-400 to-orange-500 hover:scale-105 transition-all duration-300 text-black font-bold text-lg shadow-lg disabled:opacity-60"
          >
            {loading ? "Logging in..." : "Login"}
          </button>

          <p className="text-center text-gray-300 mt-8">
            Don't have an account?
            <span className="text-yellow-400 cursor-pointer ml-2 hover:underline" onClick={() => navigate("/register")}>
              Register
            </span>
          </p>
        </form>
      </motion.div>
    </div>
  );
}

export default Login;
