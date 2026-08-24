package com.sanika.luxurystay1.service;

public interface OtpService {

    // Generates a 6-digit OTP, stores it (10 min expiry) and emails it.
    // Returns the OTP too, ONLY so the flow is testable without SMTP set up
    // — remove that from the response in production once real email is live.
    String generateAndSendOtp(String email, String purpose);

    boolean verifyOtp(String email, String otp, String purpose);
}
