import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { registerUser } from "../services/authService";
import { verifyOtp, sendOtp } from "../services/otpService";
import {
    FaUser,
    FaEnvelope,
    FaLock,
    FaEye,
    FaEyeSlash,
    FaShieldAlt,
} from "react-icons/fa";

function Register() {
    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    // OTP verification step
    const [step, setStep] = useState("form"); // "form" | "otp"
    const [otp, setOtp] = useState("");
    const [devOtp, setDevOtp] = useState(null);
    const [verifying, setVerifying] = useState(false);

    const handleRegister = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            await registerUser({ fullName, email, password });
            const otpRes = await sendOtp(email, "REGISTRATION");
            toast.success("Account created — verify your email to continue");
            setDevOtp(otpRes?.devOtp || null);
            setStep("otp");
        } catch (error) {
            const msg =
                error.response?.data?.message ||
                (error.request && !error.response
                    ? "Can't reach the server — is the backend running on localhost:8080?"
                    : "Registration failed");
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    };

    const handleVerify = async (e) => {
        e.preventDefault();
        setVerifying(true);
        try {
            const res = await verifyOtp(email, otp, "REGISTRATION");
            if (res.valid) {
                toast.success("Email verified — please login");
                navigate("/login");
            } else {
                toast.error(res.message || "Invalid or expired OTP");
            }
        } catch (error) {
            toast.error(error.response?.data?.message || "Verification failed");
        } finally {
            setVerifying(false);
        }
    };

    const handleResend = async () => {
        try {
            const res = await sendOtp(email, "REGISTRATION");
            setDevOtp(res.devOtp || null);
            toast.success("OTP resent");
        } catch (error) {
            toast.error(error.response?.data?.message || "Couldn't resend OTP");
        }
    };

    if (step === "otp") {
        return (
            <div
                className="min-h-screen bg-cover bg-center flex items-center justify-center relative"
                style={{ backgroundImage: "url('https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1600')" }}
            >
                <div className="absolute inset-0 bg-black/70"></div>
                <div className="relative z-10">
                    <form
                        onSubmit={handleVerify}
                        className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-10 w-[430px] shadow-2xl"
                    >
                        <FaShieldAlt className="text-yellow-400 text-4xl mx-auto mb-4" />
                        <h1 className="text-3xl font-bold text-white text-center">Verify Your Email</h1>
                        <p className="text-gray-300 text-center mt-3 mb-6 text-sm">
                            We sent a 6-digit code to <span className="text-yellow-400">{email}</span>
                        </p>

                        {devOtp && (
                            <p className="text-center text-xs text-amber-300 bg-amber-500/10 rounded-lg py-2 mb-4">
                                Test mode (no SMTP configured) — your OTP is <strong>{devOtp}</strong>
                            </p>
                        )}

                        <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            placeholder="Enter 6-digit OTP"
                            value={otp}
                            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                            className="w-full text-center tracking-[0.5em] text-xl px-4 py-4 rounded-xl bg-white/20 border border-white/30 text-white placeholder-gray-400 outline-none mb-6"
                            required
                        />

                        <button
                            type="submit"
                            disabled={verifying || otp.length !== 6}
                            className="w-full py-4 rounded-xl bg-gradient-to-r from-yellow-400 to-orange-500 hover:scale-105 transition-all duration-300 text-black font-bold text-lg shadow-lg disabled:opacity-60"
                        >
                            {verifying ? "Verifying..." : "Verify & Continue"}
                        </button>

                        <p className="text-center text-gray-300 mt-6 text-sm">
                            Didn't get it?
                            <span className="text-yellow-400 ml-2 cursor-pointer hover:underline" onClick={handleResend}>
                                Resend OTP
                            </span>
                        </p>
                    </form>
                </div>
            </div>
        );
    }

    return (
        <div
            className="min-h-screen bg-cover bg-center flex items-center justify-center relative"
            style={{
                backgroundImage:
                    "url('https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1600')",
            }}
        >
            {/* Dark Overlay */}
            <div className="absolute inset-0 bg-black/70"></div>

            <div className="relative z-10">
                <form
                    onSubmit={handleRegister}
                    className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-10 w-[430px] shadow-2xl"
                >
                    <h1 className="text-4xl font-bold text-white text-center">
                        Create Account
                    </h1>

                    <p className="text-gray-300 text-center mt-3 mb-8">
                        Join LuxuryStay Today
                    </p>

                    {/* Full Name */}
                    <div className="relative mb-5">
                        <FaUser className="absolute left-4 top-5 text-white" />

                        <input
                            type="text"
                            placeholder="Full Name"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            className="w-full pl-12 py-4 rounded-xl bg-white/20 border border-white/30 text-white placeholder-gray-300 outline-none"
                            required
                        />
                    </div>

                    {/* Email */}
                    <div className="relative mb-5">
                        <FaEnvelope className="absolute left-4 top-5 text-white" />

                        <input
                            type="email"
                            placeholder="Email Address"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full pl-12 py-4 rounded-xl bg-white/20 border border-white/30 text-white placeholder-gray-300 outline-none"
                            required
                        />
                    </div>

                    {/* Password */}
                    <div className="relative mb-6">
                        <FaLock className="absolute left-4 top-5 text-white" />

                        <input
                            type={showPassword ? "text" : "password"}
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full pl-12 pr-12 py-4 rounded-xl bg-white/20 border border-white/30 text-white placeholder-gray-300 outline-none"
                            required
                        />

                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-4 top-5 text-white"
                        >
                            {showPassword ? <FaEyeSlash /> : <FaEye />}
                        </button>
                    </div>

                    {/* Register Button */}
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-4 rounded-xl bg-gradient-to-r from-yellow-400 to-orange-500 hover:scale-105 transition-all duration-300 text-black font-bold text-lg shadow-lg disabled:opacity-60"
                    >
                        {loading ? "Creating account..." : "Register"}
                    </button>

                    {/* Login Link */}
                    <p className="text-center text-gray-300 mt-8">
                        Already have an account?
                        <span
                            className="text-yellow-400 ml-2 cursor-pointer hover:underline"
                            onClick={() => navigate("/login")}
                        >
              Login
            </span>
                    </p>
                </form>
            </div>
        </div>
    );
}

export default Register;