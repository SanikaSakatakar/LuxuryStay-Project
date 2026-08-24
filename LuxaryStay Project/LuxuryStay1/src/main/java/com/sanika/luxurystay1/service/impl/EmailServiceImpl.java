package com.sanika.luxurystay1.service.impl;

import com.sanika.luxurystay1.service.EmailService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailServiceImpl implements EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailServiceImpl.class);

    @Autowired
    private JavaMailSender mailSender;

    @Value("${app.mail.enabled:false}")
    private boolean mailEnabled;

    @Value("${app.mail.from:no-reply@luxurystay.com}")
    private String from;

    @Override
    public void send(String to, String subject, String body) {
        if (!mailEnabled) {
            // No SMTP configured — don't fail the calling flow (registration,
            // booking, cancellation). Just log so it's obvious in dev.
            log.info("[MAIL DISABLED] To: {} | Subject: {} | Body: {}", to, subject, body);
            return;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(from);
            message.setTo(to);
            message.setSubject(subject);
            message.setText(body);
            mailSender.send(message);
        } catch (Exception e) {
            // Never let an SMTP hiccup break booking/registration/cancellation.
            log.error("Failed to send email to {}: {}", to, e.getMessage());
        }
    }

    @Override
    public void sendOtpEmail(String to, String otp, String purpose) {
        send(to, "Your LuxuryStay OTP", "Your OTP for " + purpose + " is: " + otp
                + "\nThis code expires in 10 minutes. If you didn't request this, ignore this email.");
    }

    @Override
    public void sendBookingConfirmationEmail(String to, String hotelName, String checkIn, String checkOut, Double amount) {
        send(to, "Booking Confirmed — " + hotelName,
                "Your booking at " + hotelName + " is confirmed.\n" +
                        "Check-In: " + checkIn + "\nCheck-Out: " + checkOut + "\nAmount Paid: Rs. " + amount +
                        "\n\nThank you for choosing LuxuryStay.");
    }

    @Override
    public void sendCancellationEmail(String to, String hotelName, Double refundAmount) {
        send(to, "Booking Cancelled — " + hotelName,
                "Your booking at " + hotelName + " has been cancelled.\n" +
                        (refundAmount != null && refundAmount > 0
                                ? "A refund of Rs. " + refundAmount + " has been initiated and will reflect in 5-7 business days."
                                : "No payment was captured for this booking.") +
                        "\n\nWe hope to host you another time.");
    }
}
