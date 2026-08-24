package com.sanika.luxurystay1.service;

public interface EmailService {

    // Fire-and-forget: if app.mail.enabled=false or SMTP isn't configured,
    // this logs instead of throwing, so a broken/unset mail config never
    // takes down a booking, registration, or cancellation flow.
    void send(String to, String subject, String body);

    void sendOtpEmail(String to, String otp, String purpose);

    void sendBookingConfirmationEmail(String to, String hotelName, String checkIn, String checkOut, Double amount);

    void sendCancellationEmail(String to, String hotelName, Double refundAmount);
}
