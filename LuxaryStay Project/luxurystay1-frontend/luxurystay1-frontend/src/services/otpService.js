import api from "./api";

export async function sendOtp(email, purpose = "REGISTRATION") {
  const { data } = await api.post("/users/send-otp", { email, purpose });
  return data; // { message, devOtp } — devOtp only present until real SMTP is configured
}

export async function verifyOtp(email, otp, purpose = "REGISTRATION") {
  const { data } = await api.post("/users/verify-otp", { email, otp, purpose });
  return data; // { valid, message }
}
